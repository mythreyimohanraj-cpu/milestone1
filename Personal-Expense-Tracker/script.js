const form=document.getElementById("transactionForm");
const descriptionInput=document.getElementById("description");
const amountInput=document.getElementById("amount");
const typeInput=document.getElementById("type");
const categoryInput=document.getElementById("category");
const dateInput=document.getElementById("date");
const transactionList=document.getElementById("transactionList");
const totalIncome=document.getElementById("totalIncome");
const totalExpense=document.getElementById("totalExpense");
const balanceElement=document.getElementById("balance");
const errorMessage=document.getElementById("errorMessage");
const searchInput=document.getElementById("searchInput");
const filterType=document.getElementById("filterType");
const themeToggle=document.getElementById("themeToggle");
const exportBtn=document.getElementById("exportBtn");
const categorySummary=document.getElementById("categorySummary");

let transactions=[];
try{transactions=JSON.parse(localStorage.getItem("transactions"))||[];if(!Array.isArray(transactions))transactions=[]}
catch{transactions=[]}

function today(){const now=new Date();const offset=now.getTimezoneOffset();return new Date(now.getTime()-offset*60000).toISOString().slice(0,10)}
dateInput.value=today();

function formatCurrency(amount){return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(amount)}
function saveTransactions(){localStorage.setItem("transactions",JSON.stringify(transactions))}

function updateSummary(){
  const income=transactions.filter(item=>item.type==="income").reduce((sum,item)=>sum+item.amount,0);
  const expenses=transactions.filter(item=>item.type==="expense").reduce((sum,item)=>sum+item.amount,0);
  totalIncome.textContent=formatCurrency(income);
  totalExpense.textContent=formatCurrency(expenses);
  balanceElement.textContent=formatCurrency(income-expenses);
}

function displayTransactions(){
  const searchText=searchInput.value.toLowerCase().trim();
  const selectedType=filterType.value;
  const filtered=transactions.filter(item=>{
    const matchesSearch=item.description.toLowerCase().includes(searchText)||item.category.toLowerCase().includes(searchText);
    return matchesSearch&&(selectedType==="all"||item.type===selectedType);
  });
  transactionList.replaceChildren();
  if(filtered.length===0){
    const message=document.createElement("p");
    message.className="empty-state";
    message.textContent=transactions.length===0?"No transactions yet. Add your first transaction! 💰":"No matching transactions found.";
    transactionList.appendChild(message);return;
  }
  filtered.forEach(item=>{
    const card=document.createElement("article");card.className=`transaction-item ${item.type}`;
    const info=document.createElement("div");info.className="transaction-info";
    const title=document.createElement("h3");title.textContent=item.description;
    const details=document.createElement("p");details.textContent=`${item.category} • ${item.date}`;
    info.append(title,details);
    const right=document.createElement("div");right.className="transaction-right";
    const amount=document.createElement("span");
    amount.className=`transaction-amount ${item.type==="income"?"income-text":"expense-text"}`;
    amount.textContent=`${item.type==="income"?"+":"-"}${formatCurrency(item.amount)}`;
    const deleteButton=document.createElement("button");deleteButton.className="delete-btn";deleteButton.textContent="Delete";
    deleteButton.setAttribute("aria-label",`Delete ${item.description}`);
    deleteButton.addEventListener("click",()=>deleteTransaction(item.id));
    right.append(amount,deleteButton);card.append(info,right);transactionList.appendChild(card);
  });
}

form.addEventListener("submit",event=>{
  event.preventDefault();
  const description=descriptionInput.value.trim();
  const amount=Number(amountInput.value);
  const type=typeInput.value,category=categoryInput.value,date=dateInput.value;
  if(!description||!amountInput.value||!type||!category||!date){errorMessage.textContent="Please fill in all the fields.";return}
  if(!Number.isFinite(amount)||amount<=0){errorMessage.textContent="Amount must be a positive number.";return}
  transactions.unshift({id:crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random()}`,description,amount,type,category,date});
  saveTransactions();updateSummary();displayTransactions();updateCategorySummary();
  form.reset();dateInput.value=today();errorMessage.textContent="";
});

function deleteTransaction(id){
  transactions=transactions.filter(item=>item.id!==id);
  saveTransactions();updateSummary();displayTransactions();updateCategorySummary();
}
searchInput.addEventListener("input",displayTransactions);
filterType.addEventListener("change",displayTransactions);

function updateCategorySummary(){
  const categories={};
  transactions.filter(item=>item.type==="expense").forEach(item=>{
    categories[item.category]=(categories[item.category]||0)+item.amount;
  });
  categorySummary.replaceChildren();
  if(Object.keys(categories).length===0){
    const message=document.createElement("p");message.textContent="No expense category data available.";
    categorySummary.appendChild(message);return;
  }
  Object.entries(categories).forEach(([name,amount])=>{
    const card=document.createElement("div");card.className="category-item";
    const title=document.createElement("p");title.textContent=name;
    const value=document.createElement("h3");value.textContent=formatCurrency(amount);
    card.append(title,value);categorySummary.appendChild(card);
  });
}

themeToggle.addEventListener("click",()=>{
  document.body.classList.toggle("dark");
  const isDark=document.body.classList.contains("dark");
  themeToggle.textContent=isDark?"☀️":"🌙";
  localStorage.setItem("darkMode",isDark);
});
if(localStorage.getItem("darkMode")==="true"){document.body.classList.add("dark");themeToggle.textContent="☀️"}

exportBtn.addEventListener("click",()=>{
  if(transactions.length===0){alert("No transactions available to export!");return}
  const headers=["Description","Amount","Type","Category","Date"];
  const rows=transactions.map(item=>[item.description,item.amount,item.type,item.category,item.date]);
  const csvContent=[headers,...rows].map(row=>row.map(value=>`"${String(value).replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob=new Blob(["\uFEFF"+csvContent],{type:"text/csv;charset=utf-8;"});
  const url=URL.createObjectURL(blob);const link=document.createElement("a");
  link.href=url;link.download="expense-transactions.csv";link.click();URL.revokeObjectURL(url);
});

updateSummary();displayTransactions();updateCategorySummary();
