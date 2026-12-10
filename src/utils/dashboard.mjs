export function summarizeDashboard(equipment, loans) {
  const byDueDate = (a, b) => a.due_date.localeCompare(b.due_date);

  return {
    totalEquipment: equipment.length,
    available: equipment.filter((item) => item.status === "available").length,
    checkedOut: equipment.filter((item) => item.status === "checked_out")
      .length,
    maintenance: equipment.filter((item) => item.status === "maintenance")
      .length,
    activeLoans: loans.length,
    overdue: loans.filter((loan) => loan.is_overdue === 1).sort(byDueDate),
    dueThisWeek: loans
      .filter((loan) => loan.due_this_week === 1)
      .sort(byDueDate),
  };
}
