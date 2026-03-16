// API wrapper — all fetch calls go through here

const API = {
  async getInventory(search = "", location = "") {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (location) params.set("location", location);
    const res = await fetch(`/api/inventory?${params}`);
    if (!res.ok) throw new Error("Failed to load inventory");
    return res.json();
  },

  async getLocations() {
    const res = await fetch("/api/inventory/locations");
    if (!res.ok) throw new Error("Failed to load locations");
    return res.json();
  },

  async getItem(id) {
    const res = await fetch(`/api/inventory/${id}`);
    if (!res.ok) throw new Error("Item not found");
    return res.json();
  },

  async createItem(data) {
    const res = await fetch("/api/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to create item");
    }
    return res.json();
  },

  async updateItem(id, data) {
    const res = await fetch(`/api/inventory/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to update item");
    }
    return res.json();
  },

  async deleteItem(id) {
    const res = await fetch(`/api/inventory/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete item");
    return res.json();
  },

  async adjustQuantity(id, delta) {
    const res = await fetch(`/api/inventory/${id}/quantity`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta }),
    });
    if (!res.ok) throw new Error("Failed to adjust quantity");
    return res.json();
  },
};
