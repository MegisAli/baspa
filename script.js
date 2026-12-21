console.log("script.js подключен");

// ===== Данные: что печатаем — готово =====
// буква — первая буква номера заказа: Р-001, Ф-001, Б-001
const KINDS = {
  essay: { letter: "Р", name: "Реферат" },
  photo: { letter: "Ф", name: "Фото" },
  form: { letter: "Б", name: "Бланк" },
};

// ===== Заказы: номер по порядку у каждого вида — готово =====
const counters = { essay: 0, photo: 0, form: 0 };

function makeOrder(kind) {
  counters[kind] = counters[kind] + 1;
  const num = String(counters[kind]).padStart(3, "0");
  return { code: `${KINDS[kind].letter}-${num}`, kind: kind };
}

// ===== Состояние =====
const state = {
  queue: [], // очередь на печать: первый — в начале массива
  printed: [], // стек: напечатанные, последний — в конце массива
  actions: [], // стек: что сделали — для «Отменить»
  now: null, // что печатается сейчас
};

// ===== Элементы =====
const statsEl = document.querySelector("#stats");
const nowEl = document.querySelector("#now");
const nextEl = document.querySelector("#next");
const queueEl = document.querySelector("#queue");
const printedEl = document.querySelector("#printed");
const logBody = document.querySelector("#log");
const toast = document.querySelector("#toast");

// ===== Действия кнопок: заполним по шагам =====
const ACTION_NAMES = {
  add: "Добавить заказ",
  next: "Печатать следующий",
  repeat: "Повторить печать",
  undo: "Отменить",
  auto: "Автопечать",
  bench: "1000 заказов",
};
const ACTIONS = {};

let autoTimer = null;

function addOrder(kind) {
  const order = makeOrder(kind);

  state.queue.push(order);

  state.actions.push({ type: "add" });

  console.log(`Добавили ${order.code}, в очереди: ${state.queue.length}`);

  render();
}

function printNext() {
  if (state.queue.length === 0) {
    console.log("Очередь пуста");
    return;
  }

  const order = state.queue.shift();

  state.now = order;

  state.printed.push(order);

  state.actions.push({ type: "print" });

  console.log(`Печать ${order.code}, в очереди: ${state.queue.length}`);

  render();
}

function autoPrint() {
  if (autoTimer !== null) {
    return;
  }

  autoTimer = setInterval(() => {
    if (state.queue.length === 0) {
      clearInterval(autoTimer);
      autoTimer = null;

      console.log("Очередь пуста — автопечать выключена");
      return;
    }

    printNext();
  }, 1500);
}

function reprint() {
  const last = state.printed[state.printed.length - 1];

  if (last === undefined) {
    console.log("Нет напечатанных заказов");
    return;
  }

  showToast(`Еще раз: ${last.code}`);
  console.log(`Повторная печать ${last.code}`);
}

function undo() {
  const action = state.actions.pop();

  if (action === undefined) {
    console.log("Нечего отменять");
    return;
  }

  if (action.type === "add") {
    const order = state.queue.pop();
    console.log(`Отменили добавление ${order.code}`);
  }

  if (action.type === "print") {
    const order = state.printed.pop();
    state.queue.unshift(order);
    console.log(`Отменили печать ${order.code}`);
  }

  render();
}

ACTIONS.add = addOrder;

ACTIONS.next = printNext;

ACTIONS.repeat = reprint;

ACTIONS.undo = undo;

ACTIONS.bench = bench;

ACTIONS.auto = autoPrint;

// ===== Вывод: табло, списки, строка замера, сообщение — готово =====
function makeItem(order) {
  const li = document.createElement("li");
  li.className = "order";
  li.textContent = order.code;
  const small = document.createElement("small");
  small.textContent = KINDS[order.kind].name;
  li.append(small);
  return li;
}

function fillList(listEl, orders, emptyText) {
  listEl.innerHTML = "";
  if (orders.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = emptyText;
    listEl.append(li);
    return;
  }
  orders.forEach((order) => listEl.append(makeItem(order)));
}

function render() {
  statsEl.textContent = `В очереди: ${state.queue.length}`;
  nowEl.textContent = state.now === null ? "—" : state.now.code;
  const first = state.queue[0];
  nextEl.textContent = first === undefined ? "Следующий: никого" : `Следующий: ${first.code}`;
  fillList(queueEl, state.queue, "пусто");
  const lastFive = [...state.printed].reverse().slice(0, 5);
  fillList(printedEl, lastFive, "еще ничего");
}

function makeRow(cells) {
  const tr = document.createElement("tr");
  cells.forEach((text) => {
    const td = document.createElement("td");
    td.textContent = text;
    tr.append(td);
  });
  return tr;
}

function serveByShift(list) {
  let steps = 0;

  while (list.length > 0) {
    steps += list.length;
    list.shift();
  }

  return steps;
}

function serveByHead(list) {
  let head = 0;
  let steps = 0;

  while (head < list.length) {
    head += 1;
    steps += 1;
  }

  return steps;
}
function bench() {
  const orders = Array.from({ length: 1000 }, (_, i) => i + 1);

  const shiftSteps = serveByShift([...orders]);
  const headSteps = serveByHead([...orders]);

  logBody.innerHTML = "";

  logBody.append(makeRow(["shift", 1000, shiftSteps]));
  logBody.append(makeRow(["head", 1000, headSteps]));

  console.log(`1000 заказов: shift — ${shiftSteps} шагов, head — ${headSteps}`);
}

let toastTimer = 0;

function showToast(text) {
  toast.textContent = text;
  toast.classList.add("is-visible");
  console.log("Сообщение:", text);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2500);
}

// ===== Кнопки: действие — в data-action, вид — в data-kind =====
document.querySelector("#app").addEventListener("click", (event) => {
  const btn = event.target.closest("[data-action]");
  if (btn === null) {
    return;
  }
  const action = btn.dataset.action;
  const handler = ACTIONS[action];
  if (handler === undefined) {
    showToast(`«${ACTION_NAMES[action]}» пока не написано`);
    return;
  }
  handler(btn.dataset.kind, btn);
});

// ===== Запуск =====
render();
