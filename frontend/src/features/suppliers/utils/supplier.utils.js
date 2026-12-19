
export function filterSuppliers(suppliers = [], search = "", status = "ALL") {
  const normalizedSearch = search.trim().toLowerCase();

  return suppliers.filter((supplier) => {
    const matchesSearch =
      !normalizedSearch ||
      [
        supplier.name,
        supplier.phone,
        supplier.email,
        supplier.contactName,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(normalizedSearch)
      );

    const matchesStatus =
      status === "ALL" ||
      (status === "ACTIVE" && supplier.isActive) ||
      (status === "INACTIVE" && !supplier.isActive);

    return matchesSearch && matchesStatus;
  });
}

export function getSupplierInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function getSupplierStatusLabel(isActive) {
  return isActive ? "Active" : "Inactive";
}

export function getSupplierContact(supplier) {
  return supplier.contactName || "—";
}
