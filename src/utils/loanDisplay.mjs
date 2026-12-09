export function findEquipment(equipment, id) {
  return equipment.find((item) => item.id === id);
}

export function sortLoansByCheckoutDate(loans) {
  return [...loans].sort((a, b) =>
    b.checkout_date.localeCompare(a.checkout_date),
  );
}
