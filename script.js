
// Get HTML Elements

const form = document.getElementById("transactionForm");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const totalIncome = document.getElementById("totalIncome");
const totalExpense = document.getElementById("totalExpense");
const balanceElement = document.getElementById("balance");

const transactionList = document.getElementById("transactionList");
const emptyMessage = document.getElementById("emptyMessage");
const errorMessage = document.getElementById("errorMessage");

const filterInput = document.getElementById("filter");
const themeBtn = document.getElementById("themeBtn");
const exportBtn = document.getElementById("exportBtn");


// Load Transactions from LocalStorage

let transactions = [];

try {
    const savedData = localStorage.getItem("transactions");
    const parsedData = savedData ? JSON.parse(savedData) : [];

    if (Array.isArray(parsedData)) {
        transactions = parsedData.filter(item =>
            item &&
            typeof item.id === "string" &&
            typeof item.description === "string" &&
            typeof item.amount === "number" &&
            Number.isFinite(item.amount) &&
            item.amount > 0 &&
            ["income", "expense"].includes(item.type) &&
            typeof item.category === "string" &&
            typeof item.date === "string"
        );
    }
} catch (error) {
    console.error("Unable to load saved transactions:", error);
}


// Set Today's Date

function setTodayDate() {

    const today = new Date();

    const localDate = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().split("T")[0];

    dateInput.value = localDate;
}

setTodayDate();


// Save Transactions

function saveTransactions() {

    localStorage.setItem(
        "transactions",
        JSON.stringify(transactions)
    );

}


// Format Currency

function formatCurrency(amount) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(amount);

}


// Add Transaction

form.addEventListener("submit", function(event) {

    event.preventDefault();

    errorMessage.textContent = "";

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    // Form Validation

    if (
        !description ||
        !amountInput.value ||
        !type ||
        !category ||
        !date
    ) {

        errorMessage.textContent =
            "Please fill in all fields.";

        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {

        errorMessage.textContent =
            "Amount must be a positive number.";

        return;
    }

    const selectedDate = new Date(date + "T00:00:00");

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(selectedDate.getTime()) ||
        selectedDate.toISOString().slice(0, 10) !== date
    ) {

        errorMessage.textContent =
            "Please enter a valid date.";

        return;
    }

    // Create Transaction Object

    const transaction = {

        id: crypto.randomUUID(),

        description: description,

        amount: amount,

        type: type,

        category: category,

        date: date

    };

    // Add Transaction

    transactions.push(transaction);

    saveTransactions();

    form.reset();

    setTodayDate();

    renderTransactions();

});


// Display Transactions

function renderTransactions() {

    transactionList.replaceChildren();

    const selectedFilter = filterInput.value;

    const filteredTransactions = transactions.filter(item => {

        return selectedFilter === "all" ||
               item.type === selectedFilter;

    });

    // Empty State

    if (filteredTransactions.length === 0) {

        emptyMessage.style.display = "block";

        if (transactions.length === 0) {

            emptyMessage.textContent =
                "No transactions yet. Add your first transaction!";

        } else {

            emptyMessage.textContent =
                "No transactions found in this category.";

        }

    } else {

        emptyMessage.style.display = "none";

    }

    // Show Transactions

    filteredTransactions
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .forEach(item => {

            const transactionItem =
                document.createElement("div");

            transactionItem.className =
                `transaction-item ${item.type}-item`;

            const info = document.createElement("div");
            info.className = "transaction-info";

            const title = document.createElement("h3");
            title.textContent = item.description;

            const details = document.createElement("p");

            details.textContent =
                `${item.category} | ${item.date}`;

            info.append(title, details);

            const actions = document.createElement("div");
            actions.className = "transaction-actions";

            const amount = document.createElement("span");

            amount.className =
                `transaction-amount ${item.type}-text`;

            const sign = item.type === "income" ? "+" : "-";

            amount.textContent =
                sign + formatCurrency(item.amount);

            const deleteButton =
                document.createElement("button");

            deleteButton.className = "delete-btn";
            deleteButton.textContent = "Delete";
            deleteButton.type = "button";

            deleteButton.dataset.id = item.id;

            deleteButton.setAttribute(
                "aria-label",
                `Delete ${item.description}`
            );

            actions.append(amount, deleteButton);

            transactionItem.append(info, actions);

            transactionList.appendChild(transactionItem);

        });

    updateSummary();

}


// Update Summary Cards

function updateSummary() {

    let income = 0;
    let expense = 0;

    transactions.forEach(item => {

        if (item.type === "income") {

            income += item.amount;

        } else {

            expense += item.amount;

        }

    });

    const balance = income - expense;

    totalIncome.textContent = formatCurrency(income);

    totalExpense.textContent = formatCurrency(expense);

    balanceElement.textContent = formatCurrency(balance);

}


// Delete Transaction

transactionList.addEventListener("click", function(event) {

    if (!event.target.classList.contains("delete-btn")) {
        return;
    }

    const id = event.target.dataset.id;

    transactions = transactions.filter(item => {

        return item.id !== id;

    });

    saveTransactions();

    renderTransactions();

});


// Filter Transactions

filterInput.addEventListener("change", function() {

    renderTransactions();

});


// Dark / Light Mode

function updateThemeButton() {

    themeBtn.textContent = document.body.classList.contains("dark-mode")
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

}

themeBtn.addEventListener("click", function() {

    document.body.classList.toggle("dark-mode");

    const currentTheme =
        document.body.classList.contains("dark-mode")
            ? "dark"
            : "light";

    localStorage.setItem("theme", currentTheme);

    updateThemeButton();

});


// Load Saved Theme

if (localStorage.getItem("theme") === "dark") {

    document.body.classList.add("dark-mode");

}

updateThemeButton();


// Export Transactions as CSV

exportBtn.addEventListener("click", function() {

    if (transactions.length === 0) {

        alert("No transactions available to export.");

        return;
    }

    const headers = [
        "Description",
        "Amount",
        "Type",
        "Category",
        "Date"
    ];

    function escapeCSV(value) {

        return '"' +
            String(value).replace(/"/g, '""') +
            '"';

    }

    const rows = transactions.map(item => [

        item.description,
        item.amount,
        item.type,
        item.category,
        item.date

    ]);

    const csvContent = [

        headers,
        ...rows

    ].map(row => row.map(escapeCSV).join(","))
     .join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "expense-transactions.csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

});


// Initial Display

renderTransactions();
