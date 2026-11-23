(function (root) {
  function clone(d) {
    return JSON.parse(JSON.stringify(d));
  }

  function esc(s) {
    return String(s).replace(/[&<>]/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c];
    });
  }

  function escAttr(s) {
    return esc(s).replace(/"/g, "&quot;");
  }

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function isField(el) {
    const t = el && el.tagName;
    return t === "INPUT" || t === "TEXTAREA" || t === "SELECT";
  }

  function formatWhen(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    return (d.getMonth() + 1) + "月" + d.getDate() + "日 " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  root.PlanUtil = {
    clone: clone,
    esc: esc,
    escAttr: escAttr,
    pad2: pad2,
    isField: isField,
    formatWhen: formatWhen
  };
})(window);
