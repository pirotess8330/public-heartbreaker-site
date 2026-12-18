const calculator = document.querySelector('#rental-calculator');
const control = (id) => calculator.querySelector('#' + id);
const revenue = control('monthly-revenue');
const commission = control('commission-rate');
const money = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
});
const format = (amount) => money.format(amount);

function update() {
  const monthlyRevenue = Number(revenue.value);
  const commissionRate = Number(commission.value);
  const monthlyRent = Number(calculator.querySelector('input[name="studio-rent"]:checked').value);
  const monthlyCommission = monthlyRevenue * commissionRate / 100;
  const monthlyDifference = monthlyCommission - monthlyRent;
  const difference = monthlyDifference * 12;

  control('revenue-value').value = format(monthlyRevenue);
  control('commission-value').value = commissionRate + '%';
  revenue.setAttribute('aria-valuetext', format(monthlyRevenue) + ' per month');
  commission.setAttribute('aria-valuetext', commissionRate + ' percent');
  control('annual-difference').textContent = format(Math.abs(difference));
  control('difference-label').textContent = difference > 0
    ? 'estimated annual savings with flat rent'
    : difference < 0
      ? 'more per year with flat rent'
      : 'annual cost difference';
  control('monthly-commission').textContent = format(monthlyCommission);
  control('monthly-rent').textContent = format(monthlyRent);
  control('monthly-difference').textContent = format(Math.abs(monthlyDifference));
  control('monthly-difference-label').textContent = monthlyDifference > 0
    ? 'Potential monthly savings'
    : monthlyDifference < 0 ? 'Extra monthly cost' : 'Monthly cost difference';
  control('break-even').textContent = commissionRate
    ? 'Break-even revenue is about ' + format(monthlyRent * 100 / commissionRate) + ' per month.'
    : 'At 0% commission, flat rent adds a fixed cost.';
}

calculator.addEventListener('input', update);
calculator.addEventListener('change', update);
update();
control('rental-controls').hidden = false;
