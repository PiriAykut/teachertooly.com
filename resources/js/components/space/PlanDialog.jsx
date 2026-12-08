import PropTypes from "prop-types";
import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { PiPencilSimpleBold, PiPlayFill, PiPlusBold, PiTrashBold, PiUserCircleDuotone } from "react-icons/pi";
import Modal from "../Modal";
import ConfirmDialog from "../ConfirmDialog";
import { useRoster } from "../../hooks/useClassList";
import { removePlan, renamePlan } from "../../utils/plans";

// The teacher's lesson plans: make one, put one on the board, rename it, move it to a class
// or delete it. A plan is for one class or for any.
export default function PlanDialog({ lessons, words, classLabel, onClose }) {
  const roster = useRoster();
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState(null); // {id?, name, class_id, fromBoard}
  const [removing, setRemoving] = useState(null);

  const classes = roster.classes.map((item, i) => ({ id: item.id, name: item.name || classLabel(i + 1) }));
  // Classes only known from the plans (a paired board has no class list of its own).
  for (const plan of lessons.plans ?? []) {
    if (plan.class_id && !classes.some((item) => item.id === plan.class_id)) classes.push({ id: plan.class_id, name: plan.class_name });
  }
  const shown = (lessons.plans ?? []).filter((plan) => filter === "all" || (filter === "" ? !plan.class_id : plan.class_id === filter));

  const submit = async (event) => {
    event.preventDefault();
    const details = { name: form.name.trim(), class_id: form.class_id || null, class_name: classes.find((item) => item.id === form.class_id)?.name ?? "" };
    if (form.id) {
      try {
        await renamePlan(lessons.source, { ...details, id: form.id });
        await lessons.refresh();
        setForm(null);
      } catch {
        toast.error(words("failed"));
      }
    } else if (await lessons.create(details, form.fromBoard)) onClose();
  };
  const remove = async () => {
    const plan = removing;
    setRemoving(null);
    try {
      await removePlan(lessons.source, plan.id);
      await lessons.refresh();
    } catch {
      toast.error(words("failed"));
    }
  };

  return (
    <Modal title={words("title")} onClose={onClose}>
      {!lessons.source ? (
        <Link to="/login" className="roster-bar roster-link"><PiUserCircleDuotone aria-hidden="true" />{words("signIn")}</Link>
      ) : form ? (
        <form className="adm-form" onSubmit={submit}>
          <label className="auth-field">
            <span className="field-label">{words("name")}</span>
            <input className="tool-input w-full" autoFocus required maxLength={80} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </label>
          <label className="auth-field">
            <span className="field-label">{words("class")}</span>
            <select className="tool-input w-full" value={form.class_id ?? ""} onChange={(event) => setForm({ ...form, class_id: event.target.value })}>
              <option value="">{words("general")}</option>
              {classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          {!form.id && (
            <label className="plan-check">
              <input type="checkbox" checked={form.fromBoard} onChange={(event) => setForm({ ...form, fromBoard: event.target.checked })} />
              {words("fromBoard")}
            </label>
          )}
          <div className="adm-dialog-foot">
            <button type="button" className="secondary-button" onClick={() => setForm(null)}>{words("cancel")}</button>
            <button className="primary-button" disabled={lessons.busy || !form.name.trim()}>{words(form.id ? "ok" : "create")}</button>
          </div>
        </form>
      ) : (
        <div className="plan-list-wrap">
          <div className="plan-top">
            <select className="language-select" aria-label={words("class")} value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="all">{words("allPlans")}</option>
              <option value="">{words("general")}</option>
              {classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <button type="button" className="primary-button" onClick={() => setForm({ name: "", class_id: filter === "all" ? "" : filter, fromBoard: true })}>
              <PiPlusBold aria-hidden="true" />{words("newPlan")}
            </button>
          </div>
          {lessons.plans === null ? <p className="at-empty">{words("loading")}</p> : !shown.length ? <p className="at-empty">{words("none")}</p> : (
            <ul className="plan-list">
              {shown.map((plan) => (
                <li key={plan.id}>
                  <span className="plan-info">
                    <b>{plan.name}</b>
                    <small>{plan.class_id ? plan.class_name : words("general")} · {words("pages", { n: plan.pages })}</small>
                  </span>
                  <button type="button" className="primary-button" disabled={lessons.busy} onClick={async () => { if (await lessons.project(plan.id)) onClose(); }}>
                    <PiPlayFill aria-hidden="true" />{words("project")}
                  </button>
                  <button type="button" className="secondary-button px-3" aria-label={words("edit")} title={words("edit")} onClick={() => setForm({ id: plan.id, name: plan.name, class_id: plan.class_id })}>
                    <PiPencilSimpleBold aria-hidden="true" />
                  </button>
                  <button type="button" className="secondary-button px-3" aria-label={words("delete")} title={words("delete")} onClick={() => setRemoving(plan)}>
                    <PiTrashBold aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="tool-hint">{words("how")}</p>
        </div>
      )}
      <ConfirmDialog open={Boolean(removing)} title={words("delete")} message={words("deleteText", { name: removing?.name ?? "" })} confirmLabel={words("delete")}
        cancelLabel={words("cancel")} onCancel={() => setRemoving(null)} onConfirm={remove} />
    </Modal>
  );
}

PlanDialog.propTypes = { lessons: PropTypes.object.isRequired, words: PropTypes.func.isRequired, classLabel: PropTypes.func.isRequired, onClose: PropTypes.func.isRequired };
