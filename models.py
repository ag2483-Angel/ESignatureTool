import io
import base64
from datetime import datetime, timezone
from database import get_db

try:
    from PIL import Image
    PILLOW_AVAILABLE = True
except ImportError:
    PILLOW_AVAILABLE = False


def _now():
    return datetime.now(timezone.utc).isoformat()


def _resize_image(b64_data: str, max_size: int = 400) -> str:
    """Resize a base64 image to max_size x max_size, returning base64 JPEG."""
    if not PILLOW_AVAILABLE or not b64_data:
        return b64_data

    # Strip data URI prefix if present
    if "," in b64_data:
        b64_data = b64_data.split(",", 1)[1]

    img_bytes = base64.b64decode(b64_data)
    img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    img.thumbnail((max_size, max_size), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=80)
    return base64.b64encode(buf.getvalue()).decode()


class InventoryItem:
    COLUMNS = [
        "id", "name", "quantity", "unit", "image_data", "location",
        "calories", "serving_size", "protein_g", "carbs_g", "fat_g",
        "sodium_mg", "fiber_g", "sugar_g", "notes", "created_at", "updated_at",
    ]

    def __init__(self, **kwargs):
        for col in self.COLUMNS:
            setattr(self, col, kwargs.get(col))

    def to_dict(self):
        return {col: getattr(self, col) for col in self.COLUMNS}

    @classmethod
    def _from_row(cls, row):
        return cls(**dict(row)) if row else None

    @classmethod
    def get_all(cls, search=None, location=None):
        conn = get_db()
        query = "SELECT * FROM inventory_items WHERE 1=1"
        params = []
        if search:
            query += " AND name LIKE ?"
            params.append(f"%{search}%")
        if location:
            query += " AND location = ?"
            params.append(location)
        query += " ORDER BY name COLLATE NOCASE"
        rows = conn.execute(query, params).fetchall()
        conn.close()
        return [cls._from_row(r) for r in rows]

    @classmethod
    def get_by_id(cls, item_id: int):
        conn = get_db()
        row = conn.execute(
            "SELECT * FROM inventory_items WHERE id = ?", (item_id,)
        ).fetchone()
        conn.close()
        return cls._from_row(row)

    @classmethod
    def get_locations(cls):
        conn = get_db()
        rows = conn.execute(
            "SELECT DISTINCT location FROM inventory_items WHERE location IS NOT NULL AND location != '' ORDER BY location"
        ).fetchall()
        conn.close()
        return [r["location"] for r in rows]

    @classmethod
    def create(cls, data: dict):
        now = _now()
        image_data = _resize_image(data.get("image_data", ""))
        conn = get_db()
        cursor = conn.execute(
            """INSERT INTO inventory_items
               (name, quantity, unit, image_data, location,
                calories, serving_size, protein_g, carbs_g, fat_g,
                sodium_mg, fiber_g, sugar_g, notes, created_at, updated_at)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (
                data["name"],
                float(data.get("quantity", 1)),
                data.get("unit", "count"),
                image_data,
                data.get("location", ""),
                _float_or_none(data.get("calories")),
                data.get("serving_size", ""),
                _float_or_none(data.get("protein_g")),
                _float_or_none(data.get("carbs_g")),
                _float_or_none(data.get("fat_g")),
                _float_or_none(data.get("sodium_mg")),
                _float_or_none(data.get("fiber_g")),
                _float_or_none(data.get("sugar_g")),
                data.get("notes", ""),
                now,
                now,
            ),
        )
        conn.commit()
        item_id = cursor.lastrowid
        conn.close()
        return cls.get_by_id(item_id)

    @classmethod
    def update(cls, item_id: int, data: dict):
        existing = cls.get_by_id(item_id)
        if not existing:
            return None
        now = _now()
        # Only resize image if a new one is provided
        image_data = data.get("image_data")
        if image_data:
            image_data = _resize_image(image_data)
        else:
            image_data = existing.image_data

        conn = get_db()
        conn.execute(
            """UPDATE inventory_items SET
               name=?, quantity=?, unit=?, image_data=?, location=?,
               calories=?, serving_size=?, protein_g=?, carbs_g=?, fat_g=?,
               sodium_mg=?, fiber_g=?, sugar_g=?, notes=?, updated_at=?
               WHERE id=?""",
            (
                data.get("name", existing.name),
                float(data.get("quantity", existing.quantity)),
                data.get("unit", existing.unit),
                image_data,
                data.get("location", existing.location),
                _float_or_none(data.get("calories", existing.calories)),
                data.get("serving_size", existing.serving_size),
                _float_or_none(data.get("protein_g", existing.protein_g)),
                _float_or_none(data.get("carbs_g", existing.carbs_g)),
                _float_or_none(data.get("fat_g", existing.fat_g)),
                _float_or_none(data.get("sodium_mg", existing.sodium_mg)),
                _float_or_none(data.get("fiber_g", existing.fiber_g)),
                _float_or_none(data.get("sugar_g", existing.sugar_g)),
                data.get("notes", existing.notes),
                now,
                item_id,
            ),
        )
        conn.commit()
        conn.close()
        return cls.get_by_id(item_id)

    @classmethod
    def update_quantity(cls, item_id: int, delta: float):
        existing = cls.get_by_id(item_id)
        if not existing:
            return None
        new_qty = max(0, float(existing.quantity) + delta)
        conn = get_db()
        conn.execute(
            "UPDATE inventory_items SET quantity=?, updated_at=? WHERE id=?",
            (new_qty, _now(), item_id),
        )
        conn.commit()
        conn.close()
        return cls.get_by_id(item_id)

    @classmethod
    def delete(cls, item_id: int):
        conn = get_db()
        affected = conn.execute(
            "DELETE FROM inventory_items WHERE id=?", (item_id,)
        ).rowcount
        conn.commit()
        conn.close()
        return affected > 0


def _float_or_none(value):
    if value is None or value == "":
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None
