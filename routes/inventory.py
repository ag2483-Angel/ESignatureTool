from flask import Blueprint, jsonify, request
from models import InventoryItem

inventory_bp = Blueprint("inventory", __name__)


@inventory_bp.route("/api/inventory", methods=["GET"])
def list_items():
    search = request.args.get("search", "").strip()
    location = request.args.get("location", "").strip()
    items = InventoryItem.get_all(
        search=search or None,
        location=location or None,
    )
    return jsonify([item.to_dict() for item in items])


@inventory_bp.route("/api/inventory/locations", methods=["GET"])
def list_locations():
    return jsonify(InventoryItem.get_locations())


@inventory_bp.route("/api/inventory/<int:item_id>", methods=["GET"])
def get_item(item_id):
    item = InventoryItem.get_by_id(item_id)
    if not item:
        return jsonify({"error": "Item not found"}), 404
    return jsonify(item.to_dict())


@inventory_bp.route("/api/inventory", methods=["POST"])
def create_item():
    data = request.get_json(force=True)
    if not data or not data.get("name", "").strip():
        return jsonify({"error": "name is required"}), 400
    item = InventoryItem.create(data)
    return jsonify(item.to_dict()), 201


@inventory_bp.route("/api/inventory/<int:item_id>", methods=["PUT"])
def update_item(item_id):
    data = request.get_json(force=True)
    item = InventoryItem.update(item_id, data)
    if not item:
        return jsonify({"error": "Item not found"}), 404
    return jsonify(item.to_dict())


@inventory_bp.route("/api/inventory/<int:item_id>", methods=["DELETE"])
def delete_item(item_id):
    deleted = InventoryItem.delete(item_id)
    if not deleted:
        return jsonify({"error": "Item not found"}), 404
    return jsonify({"success": True})


@inventory_bp.route("/api/inventory/<int:item_id>/quantity", methods=["PATCH"])
def adjust_quantity(item_id):
    data = request.get_json(force=True)
    delta = data.get("delta")
    if delta is None:
        return jsonify({"error": "delta is required"}), 400
    item = InventoryItem.update_quantity(item_id, float(delta))
    if not item:
        return jsonify({"error": "Item not found"}), 404
    return jsonify(item.to_dict())
