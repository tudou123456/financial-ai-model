/* ============================================================
   票核 · 企业发票核验台 — 交互与核验逻辑
   纯前端演示：票据解析结果使用内置示例数据模拟
   ============================================================ */

const TODAY = new Date(2026, 9, 21);

const ORDERS = [
  { id: 'PO-2026-0187', supplier: '华东机电设备有限公司', taxId: '91310115MA1K3R2X8P', amount: 128600, due: '2026-10-12', item: '数控主轴组件' },
  { id: 'PO-2026-0192', supplier: '苏州精工模具有限公司', taxId: '91320505MA2H4T7L1K', amount: 86400, due: '2026-10-18', item: '精密注塑模具' },
  { id: 'PO-2026-0201', supplier: '杭州云栖数据服务有限公司', taxId: '91330106MA2C9W3F5Q', amount: 42000, due: '2026-10-20', item: '云资源年度服务' },
  { id: 'PO-2026-0213', supplier: '宁波海川物流有限公司', taxId: '91330203MA2G6H8J7R', amount: 19850, due: '2026-10-25', item: '干线运输服务' },
  { id: 'PO-2026-0224', supplier: '无锡恒新电子科技有限公司', taxId: '91320214MA1X8K5M3N', amount: 256300, due: '2026-10-28', item: '工控主板批次' },
  { id: 'PO-2026-0231', supplier: '上海启明广告有限公司', taxId: '91310000MA1FL2B6T', amount: 12800, due: '2026-09-30', item: '品牌物料制作' }
];

const SAMPLE_INVOICES = [
  {
    file: '华东机电_数电票_20261009.pdf',
    invoiceNo: '26312000000012345678',
    supplier: '华东机电设备有限公司',
    taxId: '91310115MA1K3R2X8P',
    amount: 128600,
    tax: 14785.84,
    date: '2026-10-09',
    item: '数控主轴组件'
  },
  {
    file: '苏州精工_数电票_20261016.ofd',
    invoiceNo: '26312000000012345679',
    supplier: '苏州精工模具有限公司',
    taxId: '91320505MA2H4T7L1K',
    amount: 86400,
    tax: 9939.82,
    date: '2026-10-16',
    item: '精密注塑模具'
  },
  {
    file: '云栖数据_年度服务_20261019.pdf',
    invoiceNo: '26312000000012345680',
    supplier: '杭州云栖数据服务有限公司',
    taxId: '91330106MA2C9W3F5Q',
    amount: 42000,
    tax: 2377.36,
    date: '2026-10-19',
    item: '信息技术服务费'
  },
  {
    file: '海川物流_运费结算_20261021.pdf',
    invoiceNo: '26312000000012345681',
    supplier: '宁波海川物流有限公司',
    taxId: '91330203MA2G6H8J7R',
    amount: 19849.8,
    tax: 570.94,
    date: '2026-10-21',
    item: '干线运输服务'
  },
  {
    file: '恒新电子_工控主板_20261020.pdf',
    invoiceNo: '26312000000012345682',
    supplier: '无锡恒新电子科技有限公司',
    taxId: '91320214MA1X8K5M9N',
    amount: 256300,
    tax: 29477.88,
    date: '2026-10-20',
    item: '工控主板批次'
  },
  {
    file: '华东机电_发票_补传.pdf',
    invoiceNo: '26312000000012345678',
    supplier: '华东机电设备有限公司',
    taxId: '91310115MA1K3R2X8P',
    amount: 128600,
    tax: 14785.84,
    date: '2026-10-20',
    item: '数控主轴组件'
  },
  {
    file: '海川物流_补充票据_20261021.jpg',
    invoiceNo: '26312000000012345683',
    supplier: '宁波海川物流有限公司',
    taxId: '91330203MA2G6H8J7R',
    amount: 19850,
    tax: 571.34,
    date: '2026-10-21',
    item: '干线运输服务'
  },
  {
    file: '远山印刷_电子发票_20261018.pdf',
    invoiceNo: '26312000000012345684',
    supplier: '上海远山印刷有限公司',
    taxId: '91310120MA1H8N4C2V',
    amount: 3200,
    tax: 38.83,
    date: '2026-10-18',
    item: '宣传册印刷'
  }
];

const STATUS_META = {
  passed: { label: '已开票', cls: 'pass' },
  amount: { label: '金额不符', cls: 'fail' },
  tax: { label: '主体不符', cls: 'fail' },
  duplicate: { label: '重复票据', cls: 'fail' },
  unmatched: { label: '未匹配订单', cls: 'fail' }
};

const state = {
  orders: ORDERS.map((order) => ({ ...order })),
  invoices: [],
  results: [],
  rules: { tax: true, duplicate: true, tolerance: 0.01 },
  filter: 'all',
  query: '',
  processedAt: null,
  processing: false
};

let lastFocused = null;

/* ---------------- DOM ---------------- */

const $ = (id) => document.getElementById(id);
const els = {
  dropzone: $('dropzone'),
  dropInner: $('dropzoneInner'),
  processPanel: $('processPanel'),
  processSteps: $('processSteps'),
  fileInput: $('fileInput'),
  sampleBtn: $('sampleBtn'),
  clearBtn: $('clearBtn'),
  ruleTax: $('ruleTax'),
  ruleDup: $('ruleDup'),
  toleranceGroup: $('toleranceGroup'),
  invoiceBody: $('invoiceBody'),
  invoiceTable: $('invoiceTable'),
  invoiceEmpty: $('invoiceEmpty'),
  emptyTitle: document.querySelector('#invoiceEmpty .empty-title'),
  emptyText: document.querySelector('#invoiceEmpty .empty-text'),
  orderBody: $('orderBody'),
  searchInput: $('searchInput'),
  toastStack: $('toastStack'),
  stamp: $('stamp'),
  stampNum: $('stampNum'),
  stampCaption: $('stampCaption'),
  heroCount: $('heroCount'),
  heroPending: $('heroPending'),
  heroTime: $('heroTime'),
  todayDate: $('todayDate'),
  drawer: $('drawer'),
  drawerBody: $('drawerBody'),
  drawerClose: $('drawerClose'),
  scrim: $('scrim')
};

const money = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const fmtMoney = (value) => `¥${money.format(value)}`;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);

/* ---------------- Evaluation ---------------- */

function evaluate() {
  const seen = new Map();
  const results = state.invoices.map((invoice, index) => {
    const order = state.orders.find((item) => item.supplier === invoice.supplier) || null;
    const duplicateOf = seen.get(invoice.invoiceNo) || null;
    const taxOk = Boolean(order) && invoice.taxId === order.taxId;
    const diff = order ? Number((invoice.amount - order.amount).toFixed(2)) : null;

    let status = 'passed';
    if (state.rules.duplicate && duplicateOf) {
      status = 'duplicate';
    } else if (!order) {
      status = 'unmatched';
    } else if (state.rules.tax && !taxOk) {
      status = 'tax';
    } else if (Math.abs(diff) > state.rules.tolerance + 1e-9) {
      status = 'amount';
    }

    if (!seen.has(invoice.invoiceNo)) seen.set(invoice.invoiceNo, invoice);

    return {
      index,
      invoice,
      order,
      status,
      taxOk,
      diff,
      duplicateOf,
      orderMatched: Boolean(order)
    };
  });

  state.results = results;
  return results;
}

function coveredOrderIds() {
  return new Set(
    state.results
      .filter((result) => result.status === 'passed' && result.order)
      .map((result) => result.order.id)
  );
}

/* ---------------- Rendering ---------------- */

function renderAll(stagger = false) {
  evaluate();
  renderSummary();
  renderInvoiceTable(stagger);
  renderOrders();
  renderStamp();

  els.clearBtn.disabled = state.invoices.length === 0;
}

function renderSummary() {
  const total = state.invoices.length;
  const passed = state.results.filter((result) => result.status === 'passed').length;
  const covered = coveredOrderIds().size;
  const pending = state.orders.length - covered;

  setCounter($('statTotal'), total);
  setCounter($('statPass'), passed);
  setCounter($('statFail'), total - passed);
  setCounter($('statCovered'), covered);

  els.heroCount.textContent = total;
  els.heroPending.textContent = pending;

  $('countAll').textContent = total;
  $('countPass').textContent = passed;
  $('countFail').textContent = total - passed;

  if (state.processedAt) {
    els.heroTime.textContent = state.processedAt.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}

function renderStamp() {
  const total = state.invoices.length;
  const covered = coveredOrderIds().size;
  const orderCount = state.orders.length;

  els.stampNum.textContent = `${covered}/${orderCount}`;
  if (total === 0) {
    els.stamp.classList.remove('is-stamped');
    els.stampCaption.textContent = '尚未投递票据';
    return;
  }

  els.stamp.classList.add('is-stamped');
  els.stampCaption.innerHTML = `核验完成 · 已开票 <span class="nowrap">${covered} 笔</span> · 待开票 <span class="nowrap">${orderCount - covered} 笔</span>`;
}

function setCounter(el, target) {
  const from = Number(el.dataset.value || el.textContent || 0);
  if (from === target) {
    el.textContent = target;
    el.dataset.value = target;
    return;
  }
  el.dataset.value = target;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = target;
    return;
  }
  const start = performance.now();
  const duration = 620;
  const step = (now) => {
    const progress = clamp((now - start) / duration, 0, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(from + (target - from) * eased);
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderInvoiceTable(stagger = false) {
  const rows = state.results.filter((result) => {
    const matchFilter =
      state.filter === 'all' ||
      (state.filter === 'pass' && result.status === 'passed') ||
      (state.filter === 'fail' && result.status !== 'passed');
    if (!matchFilter) return false;
    if (!state.query) return true;
    const query = state.query.toLowerCase();
    return (
      result.invoice.invoiceNo.toLowerCase().includes(query) ||
      result.invoice.supplier.toLowerCase().includes(query) ||
      (result.order && result.order.id.toLowerCase().includes(query))
    );
  });

  els.invoiceBody.innerHTML = rows.map((result, i) => invoiceRow(result, i, stagger)).join('');
  els.invoiceTable.hidden = state.invoices.length === 0;
  els.invoiceEmpty.hidden = rows.length > 0;
  if (state.invoices.length > 0 && rows.length === 0) {
    els.emptyTitle.textContent = '没有符合条件的票据';
    els.emptyText.textContent = '调整筛选条件或搜索关键词后再试。';
  } else {
    els.emptyTitle.textContent = '批次为空';
    els.emptyText.textContent = '先投递票据或载入示例批次，核验结论会逐行落在这里。';
  }

  els.invoiceBody.querySelectorAll('tr').forEach((row) => {
    row.addEventListener('click', () => openDrawer(Number(row.dataset.index)));
  });
}

function invoiceRow(result, position, stagger) {
  const { invoice, order, status } = result;
  const meta = STATUS_META[status];
  const delay = stagger ? `${Math.min(position * 45, 320)}ms` : '0ms';

  return `
    <tr class="is-clickable" data-index="${result.index}" style="animation-delay:${delay}">
      <td>
        <span class="inv-no">${invoice.invoiceNo}</span>
        <span class="file-name" title="${escapeHtml(invoice.file)}">${escapeHtml(invoice.file)}</span>
      </td>
      <td>
        <span class="supplier">${escapeHtml(invoice.supplier)}</span>
        <span class="tax-id">${invoice.taxId}</span>
      </td>
      <td class="ta-r money">${fmtMoney(invoice.amount)}</td>
      <td class="mono">${invoice.date}</td>
      <td>${order ? `<span class="order-ref">${order.id}</span>` : '<span class="muted">—</span>'}</td>
      <td><span class="chip chip-${meta.cls}">${meta.label}</span></td>
      <td class="ta-r">
        <button class="chevron" type="button" aria-label="查看 ${invoice.invoiceNo} 详情">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="m6 3 5 5-5 5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </td>
    </tr>
  `;
}

function renderOrders() {
  const covered = coveredOrderIds();
  const passedByOrder = new Map();
  state.results
    .filter((result) => result.status === 'passed' && result.order)
    .forEach((result) => {
      passedByOrder.set(result.order.id, (passedByOrder.get(result.order.id) || 0) + 1);
    });

  els.orderBody.innerHTML = state.orders
    .map((order, index) => {
      const isCovered = covered.has(order.id);
      const due = new Date(`${order.due}T00:00:00`);
      const overdueDays = Math.ceil((TODAY - due) / 86400000);
      const isOverdue = !isCovered && overdueDays > 0;
      const count = passedByOrder.get(order.id) || 0;
      const statusChip = isCovered
        ? '<span class="chip chip-pass">已开票</span>'
        : isOverdue
          ? '<span class="chip chip-fail">逾期未开票</span>'
          : '<span class="chip chip-idle">未开票</span>';

      return `
        <tr class="${isOverdue ? 'is-overdue' : ''}" style="animation-delay:${Math.min(index * 40, 240)}ms">
          <td><span class="order-ref">${order.id}</span></td>
          <td>
            <span class="supplier">${escapeHtml(order.supplier)}</span>
            <span class="cover-note">${escapeHtml(order.item)}</span>
          </td>
          <td class="ta-r money">${fmtMoney(order.amount)}</td>
          <td>
            <span class="due">${order.due}</span>
            ${isOverdue ? `<span class="due-days">逾期 ${overdueDays} 天</span>` : ''}
          </td>
          <td>
            ${statusChip}
            <span class="cover-note">${isCovered ? `匹配 ${count} 张票据` : '台账内无有效票据'}</span>
          </td>
          <td class="ta-r">
            ${
              isCovered
                ? `<button class="mini-btn ghost" type="button" data-order-view="${order.id}">查看票据</button>`
                : `<button class="mini-btn" type="button" data-order-remind="${order.id}">催票</button>`
            }
          </td>
        </tr>
      `;
    })
    .join('');

  els.orderBody.querySelectorAll('[data-order-view]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      const id = button.dataset.orderView;
      const target = state.results.find(
        (result) => result.status === 'passed' && result.order && result.order.id === id
      );
      if (target) openDrawer(target.index);
    });
  });

  els.orderBody.querySelectorAll('[data-order-remind]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.orderRemind;
      const order = state.orders.find((item) => item.id === id);
      toast(`催票提醒已发送至 ${order.id} 经办人`);
    });
  });
}

/* ---------------- Drawer ---------------- */

function openDrawer(index) {
  const result = state.results.find((item) => item.index === index);
  if (!result) return;

  const { invoice, order, status, taxOk, diff, duplicateOf } = result;
  const meta = STATUS_META[status];
  const isPass = status === 'passed';
  const reason = buildReason(result);
  const evidence = buildEvidence(result, taxOk, diff, duplicateOf);

  els.drawerBody.innerHTML = `
    <div class="invoice-sheet">
      <div class="sheet-head">
        <span class="sheet-title">增值税电子发票</span>
        <span class="sheet-kind">数电票 · 普通发票</span>
      </div>
      <p class="sheet-no">号码 ${invoice.invoiceNo} · 开票日期 ${invoice.date}</p>
      <div class="sheet-rows">
        <div class="sheet-row">
          <span class="sheet-key">销售方名称</span>
          <span class="sheet-val">${escapeHtml(invoice.supplier)}</span>
        </div>
        <div class="sheet-row">
          <span class="sheet-key">统一社会信用代码</span>
          <span class="sheet-val">${invoice.taxId}</span>
        </div>
        <div class="sheet-row">
          <span class="sheet-key">项目名称</span>
          <span class="sheet-val">${escapeHtml(invoice.item)}</span>
        </div>
        <div class="sheet-row">
          <span class="sheet-key">税额</span>
          <span class="sheet-val">${fmtMoney(invoice.tax)}</span>
        </div>
        <div class="sheet-row">
          <span class="sheet-key">价税合计</span>
          <span class="sheet-val strong">${fmtMoney(invoice.amount)}</span>
        </div>
      </div>
      <div class="sheet-foot">
        <span>${escapeHtml(invoice.file)}</span>
        <span>校验码 ****${invoice.invoiceNo.slice(-4)}</span>
      </div>
    </div>

    <div class="detail-block">
      <div class="verdict-banner ${isPass ? 'pass' : 'fail'}">
        <span class="verdict-badge">${meta.label}</span>
        <p class="verdict-text">${reason}</p>
      </div>
    </div>

    <div class="detail-block">
      <p class="detail-label">MATCHING EVIDENCE</p>
      <ul class="evidence">
        ${evidence}
      </ul>
    </div>

    <div class="drawer-actions">
      <button class="btn-outline ${isPass ? 'primary' : ''}" type="button" data-action="review">
        ${isPass ? '确认入账' : '转人工复核'}
      </button>
      <button class="btn-outline" type="button" data-action="download">下载留档</button>
    </div>
  `;

  els.drawerBody.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.action === 'review') {
        toast(
          isPass
            ? `${invoice.invoiceNo} 已确认入账，回写 ERP 成功`
            : `${invoice.invoiceNo} 已推送人工复核队列 · 工单 FP-2026-0412`,
          3200
        );
      } else {
        toast('票据原件已加入下载队列（演示）');
      }
    });
  });

  els.drawer.classList.add('is-open');
  els.scrim.classList.add('is-open');
  els.drawer.setAttribute('aria-hidden', 'false');
  els.drawer.inert = false;
  document.body.style.overflow = 'hidden';
  lastFocused = document.activeElement;
  els.drawerClose.focus({ preventScroll: true });
}

function buildReason(result) {
  const { invoice, order, status, diff, duplicateOf, taxOk } = result;
  switch (status) {
    case 'passed':
      return `票面信息与采购订单 ${order.id} 匹配，金额与税号校验通过，已计入该订单开票状态。`;
    case 'amount':
      return `价税合计 ${fmtMoney(invoice.amount)} 与 ${order.id} 相差 ${fmtMoney(Math.abs(diff))}，超出当前容差 ${fmtMoney(state.rules.tolerance)}，需人工复核。`;
    case 'tax':
      return `销售方税号与供应商主档不一致，发票主体存在风险，需核对是否为换开或错票。`;
    case 'duplicate':
      return `票号与批次内已核验票据重复，本张不计入核销。如为补传件，请留档说明。`;
    default:
      return `采购订单台账中未找到该销售方的应付订单，请确认是否误投，或补录合同后重新核验。`;
  }
}

function buildEvidence(result, taxOk, diff, duplicateOf) {
  const { invoice, order, status } = result;
  const items = [];

  if (order) {
    items.push({
      label: '订单匹配',
      value: `${order.id} · 供应商一致`,
      flag: '通过',
      flagCls: 'ok'
    });
  } else {
    items.push({
      label: '订单匹配',
      value: '台账中无对应订单',
      flag: '异常',
      flagCls: 'fail'
    });
  }

  if (!order) {
    items.push({ label: '税号校验', value: invoice.taxId, flag: '跳过', flagCls: '' });
    items.push({ label: '金额校验', value: '无订单可比对', flag: '跳过', flagCls: '' });
  } else if (!state.rules.tax) {
    items.push({
      label: '税号校验',
      value: taxOk ? `${invoice.taxId} · 一致` : `${invoice.taxId} ≠ ${order.taxId}`,
      flag: '未启用',
      flagCls: ''
    });
  } else {
    items.push({
      label: '税号校验',
      value: taxOk ? `${invoice.taxId} · 一致` : `${invoice.taxId} ≠ ${order.taxId}`,
      flag: taxOk ? '通过' : '异常',
      flagCls: taxOk ? 'ok' : 'fail'
    });
  }

  if (order) {
    const within = Math.abs(diff) <= state.rules.tolerance + 1e-9;
    items.push({
      label: '金额校验',
      value: `差额 ${fmtMoney(Math.abs(diff))} · 容差 ${fmtMoney(state.rules.tolerance)}`,
      flag: within ? '通过' : '异常',
      flagCls: within ? 'ok' : 'fail'
    });
  }

  if (!state.rules.duplicate) {
    items.push({
      label: '重复检测',
      value: duplicateOf ? `票号 ${duplicateOf.invoiceNo} 已存在` : '未发现重复票号',
      flag: '未启用',
      flagCls: ''
    });
  } else {
    items.push({
      label: '重复检测',
      value: duplicateOf ? `与票号 ${duplicateOf.invoiceNo} 重复` : '批次内首次出现',
      flag: duplicateOf ? '异常' : '通过',
      flagCls: duplicateOf ? 'fail' : 'ok'
    });
  }

  return items
    .map(
      (item) => `
        <li>
          <span class="ev-label">${item.label}</span>
          <span class="ev-value ${item.flagCls === 'fail' ? 'fail' : ''}">${item.value}</span>
          <span class="ev-flag ${item.flagCls}">${item.flag}</span>
        </li>
      `
    )
    .join('');
}

function closeDrawer() {
  els.drawer.classList.remove('is-open');
  els.scrim.classList.remove('is-open');
  els.drawer.setAttribute('aria-hidden', 'true');
  els.drawer.inert = true;
  document.body.style.overflow = '';
  if (lastFocused && typeof lastFocused.focus === 'function') {
    lastFocused.focus({ preventScroll: true });
  }
  lastFocused = null;
}

/* ---------------- Batch processing ---------------- */

const PROCESS_STEPS = [
  '版式识别与票面字段抽取',
  '购销方名称与税号校验',
  '采购订单与金额逐笔比对',
  '重复票据检测与台账回写'
];

async function runBatch(invoices, message) {
  if (state.processing || invoices.length === 0) return;
  state.processing = true;
  els.sampleBtn.disabled = true;
  els.clearBtn.disabled = true;

  els.dropInner.hidden = true;
  els.processPanel.hidden = false;
  els.processSteps.innerHTML = PROCESS_STEPS.map(
    (step, index) =>
      `<li data-step="${index}"><span class="pip"></span><span>${step}</span><span class="ms">待执行</span></li>`
  ).join('');

  for (let i = 0; i < PROCESS_STEPS.length; i += 1) {
    const item = els.processSteps.querySelector(`[data-step="${i}"]`);
    if (i > 0) {
      const previous = els.processSteps.querySelector(`[data-step="${i - 1}"]`);
      previous.classList.remove('is-active');
      previous.classList.add('is-done');
      previous.querySelector('.ms').textContent = '完成';
    }
    item.classList.add('is-active');
    item.querySelector('.ms').textContent = '进行中';
    await sleep(430);
  }

  const last = els.processSteps.querySelector(`[data-step="${PROCESS_STEPS.length - 1}"]`);
  last.classList.remove('is-active');
  last.classList.add('is-done');
  last.querySelector('.ms').textContent = '完成';
  await sleep(280);

  state.invoices = invoices.map((invoice, index) => ({ ...invoice, id: `inv-${index}` }));
  state.processedAt = new Date();
  state.filter = 'all';
  state.query = '';
  els.searchInput.value = '';
  document.querySelectorAll('.tab').forEach((tab) => {
    const active = tab.dataset.filter === 'all';
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  renderAll(true);

  els.processPanel.hidden = true;
  els.dropInner.hidden = false;
  els.sampleBtn.disabled = false;
  state.processing = false;
  toast(message, 3400);
}

function loadSamples() {
  runBatch(
    SAMPLE_INVOICES.map((invoice) => ({ ...invoice })),
    '示例批次载入完成：8 张票据已核验，4 笔订单完成开票'
  );
}

function handleFiles(fileList) {
  const files = Array.from(fileList).filter((file) => file.size >= 0);
  if (files.length === 0) return;

  const invoices = files.map((file, index) => {
    const sample = SAMPLE_INVOICES[index % SAMPLE_INVOICES.length];
    return { ...sample, file: file.name };
  });

  runBatch(
    invoices,
    `本地演示解析完成，${files.length} 个文件的票面字段取自示例数据`
  );
  els.fileInput.value = '';
}

/* ---------------- Toast ---------------- */

function toast(message, duration = 2600) {
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  els.toastStack.appendChild(node);
  window.setTimeout(() => {
    node.classList.add('is-out');
    window.setTimeout(() => node.remove(), 320);
  }, duration);
}

/* ---------------- Events ---------------- */

function initEvents() {
  els.sampleBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    loadSamples();
  });

  els.dropzone.addEventListener('click', (event) => {
    if (state.processing || event.target.closest('button')) return;
    els.fileInput.click();
  });

  els.dropzone.addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && !state.processing) {
      event.preventDefault();
      els.fileInput.click();
    }
  });

  els.fileInput.addEventListener('change', () => handleFiles(els.fileInput.files));

  ['dragenter', 'dragover'].forEach((type) => {
    els.dropzone.addEventListener(type, (event) => {
      event.preventDefault();
      if (!state.processing) els.dropzone.classList.add('is-dragover');
    });
  });

  ['dragleave', 'drop'].forEach((type) => {
    els.dropzone.addEventListener(type, (event) => {
      event.preventDefault();
      els.dropzone.classList.remove('is-dragover');
    });
  });

  els.dropzone.addEventListener('drop', (event) => {
    if (state.processing) return;
    const files = event.dataTransfer && event.dataTransfer.files;
    if (files && files.length) handleFiles(files);
  });

  els.clearBtn.addEventListener('click', () => {
    if (state.processing) return;
    state.invoices = [];
    state.results = [];
    state.processedAt = null;
    state.filter = 'all';
    state.query = '';
    els.searchInput.value = '';
    els.heroTime.textContent = '—';
    els.dropzone.classList.remove('is-dragover');
    renderAll();
    toast('批次已清空，台账状态恢复为未开票');
  });

  els.ruleTax.addEventListener('change', () => {
    state.rules.tax = els.ruleTax.checked;
    recalcFromRules('税号校验');
  });

  els.ruleDup.addEventListener('change', () => {
    state.rules.duplicate = els.ruleDup.checked;
    recalcFromRules('重复票据检测');
  });

  els.toleranceGroup.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-tol]');
    if (!button) return;
    state.rules.tolerance = Number(button.dataset.tol);
    els.toleranceGroup.querySelectorAll('button').forEach((item) => {
      item.classList.toggle('is-active', item === button);
    });
    recalcFromRules(`金额容差 ${fmtMoney(state.rules.tolerance)}`);
  });

  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.filter = tab.dataset.filter;
      document.querySelectorAll('.tab').forEach((item) => {
        const active = item === tab;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      });
      renderInvoiceTable();
    });
  });

  els.searchInput.addEventListener('input', () => {
    state.query = els.searchInput.value.trim();
    renderInvoiceTable();
  });

  els.drawerClose.addEventListener('click', closeDrawer);
  els.scrim.addEventListener('click', closeDrawer);

  document.addEventListener('focusin', (event) => {
    if (!els.drawer.classList.contains('is-open')) return;
    if (!els.drawer.contains(event.target)) {
      els.drawerClose.focus({ preventScroll: true });
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!els.drawer.classList.contains('is-open')) return;

    if (event.key === 'Escape') {
      closeDrawer();
      return;
    }

    if (event.key !== 'Tab') return;
    const focusables = Array.from(
      els.drawer.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter((node) => !node.disabled);
    if (focusables.length === 0) return;

    event.preventDefault();
    const current = focusables.indexOf(document.activeElement);
    const direction = event.shiftKey ? -1 : 1;
    const next =
      current === -1
        ? (event.shiftKey ? focusables.length - 1 : 0)
        : (current + direction + focusables.length) % focusables.length;
    focusables[next].focus();
  });
}

function recalcFromRules(label) {
  renderAll();
  if (state.invoices.length === 0) return;
  const passed = state.results.filter((result) => result.status === 'passed').length;
  toast(`已按新的「${label}」口径重算：通过 ${passed} / ${state.invoices.length} 张`);
}

/* ---------------- Init ---------------- */

function init() {
  const date = new Date();
  els.todayDate.textContent = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;

  initEvents();
  renderAll();

  els.stampNum.textContent = `0/${state.orders.length}`;
  els.heroPending.textContent = state.orders.length;
}

document.addEventListener('DOMContentLoaded', init);
