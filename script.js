$(document).ready(function () {
  let expenses = JSON.parse(localStorage.getItem("expenses")) || [];
  let categoryChart, monthlyChart;

  function saveExpenses() {
    localStorage.setItem("expenses", JSON.stringify(expenses));
  }

  function renderExpenses() {
    let expenseList = $("#expense-list");
    expenseList.empty();

    let total = 0;
    let categoryTotals = {};
    let monthlyTotals = {};

    expenses.forEach((expense, index) => {
      total += parseFloat(expense.amount);

      // Category sum
      categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + parseFloat(expense.amount);

      // Monthly sum
      let month = expense.date.substring(0, 7);
      monthlyTotals[month] = (monthlyTotals[month] || 0) + parseFloat(expense.amount);

      let row = `
        <tr>
          <td>${expense.name}</td>
          <td>$${expense.amount}</td>
          <td>${expense.date}</td>
          <td>${expense.category}</td>
          <td>
            <button class="btn btn-danger btn-sm delete-btn" data-index="${index}">
              <i class="fa fa-trash"></i>
            </button>
          </td>
        </tr>
      `;
      expenseList.append(row);
    });

    // Update totals
    $("#total-expenses").text(`$${total.toFixed(2)}`);

    // Top category
    let topCat = Object.keys(categoryTotals).reduce((a, b) => categoryTotals[a] > categoryTotals[b] ? a : b, "-");
    $("#top-category").text(topCat);

    // Monthly average
    let avg = Object.values(monthlyTotals).length ? (total / Object.values(monthlyTotals).length).toFixed(2) : 0;
    $("#monthly-average").text(`$${avg}`);

    // Save + charts + insights
    saveExpenses();
    updateCharts(categoryTotals, monthlyTotals);
    generateInsights(categoryTotals, total);
  }

  // Add expense
  $("#expense-form").submit(function (e) {
    e.preventDefault();
    let expense = {
      name: $("#expense-name").val(),
      amount: $("#expense-amount").val(),
      date: $("#expense-date").val(),
      category: $("#expense-category").val()
    };
    expenses.push(expense);
    renderExpenses();
    $("#expense-form")[0].reset();
  });

  // Delete expense
  $(document).on("click", ".delete-btn", function () {
    let index = $(this).data("index");
    expenses.splice(index, 1);
    renderExpenses();
  });

  // Search
  $("#search-bar").on("keyup", function () {
    let value = $(this).val().toLowerCase();
    $("#expense-list tr").filter(function () {
      $(this).toggle($(this).text().toLowerCase().indexOf(value) > -1);
    });
  });

  // Filter by category & month
  $("#filter-category, #filter-month").on("change", function () {
    let cat = $("#filter-category").val();
    let month = $("#filter-month").val();
    $("#expense-list tr").filter(function () {
      let matchesCat = cat === "" || $(this).find("td:eq(3)").text() === cat;
      let matchesMonth = month === "" || $(this).find("td:eq(2)").text().startsWith(month);
      $(this).toggle(matchesCat && matchesMonth);
    });
  });

  // Export CSV
  $("#export-btn").click(function () {
    let csv = "Name,Amount,Date,Category\n";
    expenses.forEach(exp => {
      csv += `${exp.name},${exp.amount},${exp.date},${exp.category}\n`;
    });
    let blob = new Blob([csv], { type: "text/csv" });
    let link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "expenses.csv";
    link.click();
  });

  // Export PDF
  $("#pdf-btn").click(function () {
    const { jsPDF } = window.jspdf;
    let doc = new jsPDF();
    doc.text("Expense Report", 14, 16);
    let rows = expenses.map(e => [e.name, e.amount, e.date, e.category]);
    doc.autoTable({
      head: [["Name", "Amount", "Date", "Category"]],
      body: rows
    });
    doc.save("expenses.pdf");
  });

  // Dark Mode
  $("#dark-mode-toggle").click(function () {
    $("body").toggleClass("dark-mode");
  });

  // Charts
  function updateCharts(categoryData, monthlyData) {
    if (categoryChart) categoryChart.destroy();
    if (monthlyChart) monthlyChart.destroy();

    categoryChart = new Chart($("#categoryChart"), {
      type: "pie",
      data: {
        labels: Object.keys(categoryData),
        datasets: [{
          data: Object.values(categoryData),
          backgroundColor: ["#ff6384", "#36a2eb", "#ffce56", "#4caf50", "#9c27b0"]
        }]
      }
    });

    monthlyChart = new Chart($("#monthlyChart"), {
      type: "line",
      data: {
        labels: Object.keys(monthlyData),
        datasets: [{
          label: "Expenses ($)",
          data: Object.values(monthlyData),
          borderColor: "#36a2eb",
          fill: false
        }]
      }
    });
  }

  // AI Insights (rule-based for now)
  function generateInsights(categoryTotals, total) {
    if (total === 0) {
      $("#ai-insights").html("💡 <strong>Insights:</strong> Add expenses to see AI-style financial tips here!");
      return;
    }
    let topCat = Object.keys(categoryTotals).reduce((a, b) => categoryTotals[a] > categoryTotals[b] ? a : b);
    let percent = ((categoryTotals[topCat] / total) * 100).toFixed(1);
    $("#ai-insights").html(`💡 <strong>Insights:</strong> You spent <b>${percent}%</b> of your money on <b>${topCat}</b>. Consider budgeting better!`);
  }

  // Initial load
  renderExpenses();
});
