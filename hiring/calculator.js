(() => {
  const calculator = document.querySelector("#rental-calculator");
  if (
    !calculator ||
    calculator.dataset.bmState !== "verified" ||
    !calculator.querySelector('input[name="studio-rent"]:checked')
  )
    return;
  const control = (id) => calculator.querySelector("#" + id);
  const revenue = control("monthly-revenue");
  const commission = control("commission-rate");
  const format = (amount) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);

  function update() {
    const monthlyRevenue = Number(revenue.value);
    const commissionRate = Number(commission.value);
    const selected = calculator.querySelector(
      'input[name="studio-rent"]:checked',
    );
    const monthlyRent = Number(selected.value);
    const link = calculator
      .closest("section")
      .querySelector("[data-bm-builder]");
    if (link && /^[a-z0-9-]+$/.test(selected.dataset.serviceId || "")) {
      const builder = new URL("/business-services/build/", location.origin);
      builder.hash =
        "v=" +
        encodeURIComponent(calculator.dataset.bmRelease) +
        "&items=" +
        encodeURIComponent(selected.dataset.serviceId);
      link.href = builder.pathname + builder.hash;
    }
    const monthlyCommission = (monthlyRevenue * commissionRate) / 100;
    const monthlyDifference = monthlyCommission - monthlyRent;
    const difference = monthlyDifference * 12;

    control("revenue-value").value = format(monthlyRevenue);
    control("commission-value").value = commissionRate + "%";
    revenue.setAttribute(
      "aria-valuetext",
      format(monthlyRevenue) + " per month",
    );
    commission.setAttribute("aria-valuetext", commissionRate + " percent");
    control("annual-difference").textContent = format(Math.abs(difference));
    control("difference-label").textContent =
      difference > 0
        ? "estimated annual savings with flat rent"
        : difference < 0
          ? "more per year with flat rent"
          : "annual cost difference";
    control("monthly-commission").textContent = format(monthlyCommission);
    control("monthly-rent").textContent = format(monthlyRent);
    control("monthly-difference").textContent = format(
      Math.abs(monthlyDifference),
    );
    control("monthly-difference-label").textContent =
      monthlyDifference > 0
        ? "Potential monthly savings"
        : monthlyDifference < 0
          ? "Extra monthly cost"
          : "Monthly cost difference";
    control("break-even").textContent = commissionRate
      ? "Break-even revenue is about " +
        format((monthlyRent * 100) / commissionRate) +
        " per month."
      : "At 0% commission, flat rent adds a fixed cost.";
  }

  calculator.addEventListener("input", update);
  calculator.addEventListener("change", update);
  update();
  control("rental-controls").hidden = false;
})();
