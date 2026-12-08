"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import BottomSheet from "@/components/app/BottomSheet";
import { useApp } from "@/i18n/app";
import { PT } from "@/i18n/planner";
import {
  deleteItem,
  duplicateItem,
  fromCandidate,
  lockViolations,
  moveItem,
  moveToDate,
  setLock,
  setState,
  sortByTime,
  toCandidate,
  warnings,
  type Body,
  type OpResult,
  type Warning,
} from "@/lib/plan/ops";
import { browserKV, loadDraft, newId, saveDraft, type Draft } from "@/lib/plan/repo";
import { byVisit, candidatesOf, DAY_META, resolvedTimes } from "@/lib/plan/select";
import { canWrite, commit, getTripState, useTrip } from "@/lib/plan/store";
import { PERIODS, type ScheduleItem, type TripPlan } from "@/lib/plan/types";
import { saveErrorText } from "./actions";
import { openEditor, setEditingDirty, toast } from "./bus";
import { downloadPlan } from "./file";
import { dayLabel, itemName, placeName, stamp, timeText } from "./fmt";
import ItemEditor, { type EditorMode } from "./ItemEditor";
import ShiftSheet from "./ShiftSheet";
import { Btn, Confirm, FullScreen, IconChevron, IconDots, IconLock } from "./ui";

type Ask =
  | { kind: "unlock"; id: string }
  | { kind: "delete"; id: string }
  | { kind: "cancel"; id: string }
  | { kind: "unsaved" }
  | { kind: "warn"; list: string[] }
  | { kind: "external" }
  | { kind: "draft"; draft: Draft }
  | { kind: "save-error"; text: string };

const bodyOf = (p: Pick<TripPlan, "items" | "spots">): Body => ({ items: p.items, spots: p.spots });
const same = (a: Body, b: Body) => JSON.stringify(a) === JSON.stringify(b);
const warnKey = (w: Warning) => (w.kind === "base-outdated" ? w.kind : `${w.kind}:${w.a}:${w.b}`);

/**
 * 予定の管理（S-02）。全画面。
 * 保存済みの計画をコピーした下書きを編集し、「保存」で 1 つのリビジョンとして保存する。
 * 下書きは端末に自動で控え、閉じても続きから編集できる。
 */
export default function Planner({ date, itemId, tab: initialTab, onClose }: { date?: string; itemId?: string; tab?: "candidates"; onClose: () => void }) {
  const { lang, t: at } = useApp();
  const t = PT[lang];
  const s = useTrip();
  const [base, setBase] = useState<TripPlan>(() => getTripState().plan);
  const [draft, setDraft] = useState<Body>(() => bodyOf(getTripState().plan));
  const [tab, setTab] = useState<string>(initialTab ?? (date && DAY_META.some((d) => d.date === date) ? date : DAY_META[0].date));
  const [editor, setEditor] = useState<EditorMode | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [shiftId, setShiftId] = useState<string | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(itemId ?? null);
  const [draftChecked, setDraftChecked] = useState(false);
  const warnAck = useRef(false);

  const dirty = useMemo(() => !same(draft, bodyOf(base)), [draft, base]);
  const writable = canWrite(s);

  // 未保存の下書き（前回閉じたときのもの）があれば続きから
  useEffect(() => {
    const d = loadDraft(browserKV());
    if (d && !same(bodyOf(d.plan), bodyOf(getTripState().plan))) setAsk({ kind: "draft", draft: d });
    else setDraftChecked(true);
  }, []);

  // 下書きを端末に控える（少し待ってまとめて）。Service Worker の自動更新も止める
  useEffect(() => {
    setEditingDirty(dirty);
    if (!draftChecked) return;
    const h = setTimeout(() => {
      saveDraft(browserKV(), dirty ? { baseRevision: base.revisionId, plan: { ...base, ...draft }, at: new Date().toISOString() } : null);
    }, 300);
    return () => clearTimeout(h);
  }, [dirty, draft, base, draftChecked]);
  useEffect(() => () => setEditingDirty(false), []);

  // 指定された予定まで送って、少しの間だけ目立たせる
  useEffect(() => {
    if (!flash) return;
    const el = document.querySelector(`[data-row="${CSS.escape(flash)}"]`);
    el?.scrollIntoView({ block: "center" });
    const h = setTimeout(() => setFlash(null), 1600);
    return () => clearTimeout(h);
  }, [flash, tab]);

  const apply = (r: OpResult, msg?: string) => {
    if (!r.ok) {
      setError(t.opError[r.error] ?? t.err.invalid);
      return false;
    }
    setError(null);
    setDraft(r.body);
    if (msg) toast({ text: msg });
    return true;
  };

  const find = (id: string) => draft.items.find((x) => x.id === id);
  const nameOf = (id: string) => {
    const it = find(id);
    return it ? itemName(it, lang) : id;
  };
  const warnText = (w: Warning) =>
    w.kind === "overlap" ? t.warnOverlap(nameOf(w.a), nameOf(w.b)) : w.kind === "order-time" ? t.warnOrder(nameOf(w.a), nameOf(w.b)) : t.baseOutdated;

  const allWarnings = useMemo(() => warnings(draft), [draft]);
  const warnedIds = useMemo(() => new Set(allWarnings.flatMap((w) => (w.kind === "base-outdated" ? [] : [w.a, w.b]))), [allWarnings]);

  const close = () => {
    if (dirty) setAsk({ kind: "unsaved" });
    else onClose();
  };

  const save = (force = false) => {
    if (!writable) return;
    const latest = getTripState();
    if (!force && latest.plan.revisionId !== base.revisionId) {
      setAsk({ kind: "external" });
      return;
    }
    if (lockViolations(bodyOf(base), draft).length > 0) {
      setError(t.err.lockViolation);
      return;
    }
    if (!warnAck.current) {
      const before = new Set(warnings(bodyOf(base)).map(warnKey));
      const fresh = allWarnings.filter((w) => !before.has(warnKey(w)));
      if (fresh.length > 0) {
        setAsk({ kind: "warn", list: fresh.map(warnText) });
        return;
      }
    }
    warnAck.current = false;
    const r = commit(draft, "save");
    if (!r.ok) {
      setAsk({ kind: "save-error", text: saveErrorText(r, lang) });
      return;
    }
    saveDraft(browserKV(), null);
    setEditingDirty(false);
    toast({ text: t.saved });
    onClose();
  };

  const isCand = tab === "candidates";
  const dayItems = isCand ? candidatesOf({ ...base, ...draft }) : draft.items.filter((x) => x.placement === "scheduled" && x.date === tab).sort(byVisit);
  const candCount = draft.items.filter((x) => x.placement === "candidate").length;
  const menuItem = menu ? find(menu) : undefined;

  const row = (it: ScheduleItem, i: number, list: ScheduleItem[]) => {
    const name = itemName(it, lang);
    const times = resolvedTimes(it, s.priv);
    const time = timeText(times.start, times.end);
    const place = placeName(it, draft, lang);
    const upDisabled = it.locked || (isCand ? i === 0 : i === 0 && it.period === PERIODS[0]);
    const downDisabled = it.locked || (isCand ? i === list.length - 1 : i === list.length - 1 && it.period === PERIODS[PERIODS.length - 1]);
    return (
      <li
        key={it.id}
        data-row={it.id}
        data-testid="planner-row"
        data-state={it.state}
        data-locked={it.locked || undefined}
        className={`flex items-stretch gap-1 border-b border-hair transition-colors last:border-b-0 ${flash === it.id ? "bg-rose/10" : ""}`}
      >
        <button type="button" onClick={() => setEditor({ kind: "edit", id: it.id })} className="press min-w-0 flex-1 py-2.5 pl-1 text-left" data-testid="row-edit">
          <span className="flex items-center gap-1.5 text-[12.5px] text-ink-2">
            {time && <span className="font-latin text-[14px] font-semibold text-ink-1">{time}</span>}
            {it.locked && (
              <span className="inline-flex items-center text-ink-2" aria-label={t.locked} title={t.locked}>
                <IconLock />
              </span>
            )}
            {it.confirm !== "planned" && <span className="rounded-full border border-hair px-1.5 text-[11.5px]">{t.status[it.confirm]}</span>}
            {it.state !== "pending" && (
              <span className={`rounded-full px-1.5 text-[11.5px] font-semibold ${it.state === "completed" ? "bg-sea-2/15 text-sea-2" : "bg-vermilion/10 text-vermilion"}`} data-testid="row-state">
                {it.state === "completed" ? t.completedBadge : t.cancelledBadge}
              </span>
            )}
            {warnedIds.has(it.id) && (
              <span className="text-[12px] text-vermilion" aria-label={t.warnTitle} data-testid="row-warn">
                ⚠
              </span>
            )}
          </span>
          <span className={`mt-0.5 block text-[15.5px] font-semibold leading-snug ${it.state === "cancelled" ? "text-ink-3 line-through" : ""}`}>{name}</span>
          {place && place !== name && <span className="block truncate text-[12.5px] text-ink-3">{place}</span>}
        </button>
        <div className="flex flex-none items-center">
          <button
            type="button"
            className="press flex h-11 w-11 items-center justify-center rounded-full text-ink-1 disabled:text-ink-3/50"
            disabled={upDisabled}
            onClick={() => apply(moveItem(draft, it.id, -1))}
            aria-label={`${t.up}: ${name}`}
            data-testid="row-up"
          >
            <IconChevron dir="up" />
          </button>
          <button
            type="button"
            className="press flex h-11 w-11 items-center justify-center rounded-full text-ink-1 disabled:text-ink-3/50"
            disabled={downDisabled}
            onClick={() => apply(moveItem(draft, it.id, 1))}
            aria-label={`${t.down}: ${name}`}
            data-testid="row-down"
          >
            <IconChevron dir="down" />
          </button>
          <button
            type="button"
            className="press flex h-11 w-11 items-center justify-center rounded-full text-ink-1"
            onClick={() => setMenu(it.id)}
            aria-label={t.itemMenu(name)}
            aria-haspopup="dialog"
            data-testid="row-menu"
          >
            <IconDots />
          </button>
        </div>
      </li>
    );
  };

  return (
    <FullScreen
      open
      onClose={close}
      title={t.planner}
      testId="planner"
      right={
        <button type="button" onClick={() => setAdding(true)} disabled={!writable} className="press flex min-h-11 items-center rounded-full bg-ink-1 px-3.5 text-[13.5px] font-semibold text-white disabled:opacity-40" data-testid="planner-add">
          ＋ {t.addItem}
        </button>
      }
      footer={
        <div className="flex items-center gap-2.5">
          <p className="min-w-0 flex-1 text-[12px] leading-snug text-ink-3" data-testid="planner-dirty">
            {dirty ? t.unsavedTitle : t.offlineOk}
          </p>
          <Btn primary disabled={!dirty || !writable} onClick={() => save()} testId="planner-save" className="min-w-[6.5rem]">
            {t.save}
          </Btn>
        </div>
      }
    >
      {/* 日付・候補のタブ */}
      <div role="tablist" aria-label={t.date} className="sticky top-0 z-10 flex gap-1.5 overflow-x-auto border-b border-hair bg-canvas/95 px-3 py-2 backdrop-blur" data-testid="planner-tabs">
        {DAY_META.map((d) => (
          <button
            key={d.date}
            type="button"
            role="tab"
            aria-selected={tab === d.date}
            onClick={() => setTab(d.date)}
            className={`press min-h-11 flex-none rounded-full px-3.5 text-[13.5px] font-semibold ${tab === d.date ? "bg-ink-1 text-white" : "border border-hair bg-surface"}`}
            data-tab={d.date}
          >
            {dayLabel(d.date, lang)}
          </button>
        ))}
        <button
          type="button"
          role="tab"
          aria-selected={isCand}
          onClick={() => setTab("candidates")}
          className={`press min-h-11 flex-none rounded-full px-3.5 text-[13.5px] font-semibold ${isCand ? "bg-ink-1 text-white" : "border border-hair bg-surface"}`}
          data-tab="candidates"
        >
          {t.candidates}
          {candCount > 0 && <span className="font-latin ml-1">{candCount}</span>}
        </button>
      </div>

      <div className="px-3 pb-10 pt-2">
        {!writable && (
          <p role="alert" className="mb-2 rounded-xl bg-vermilion/10 px-3 py-2 text-[13px] text-vermilion">
            {s.status === "unsupported" ? t.unsupportedBody : t.err.blocked}
          </p>
        )}
        {s.baseOutdated && <p className="mb-2 rounded-xl bg-ink-1/[0.05] px-3 py-2 text-[12.5px] leading-relaxed text-ink-2">{t.baseOutdated}</p>}
        {error && (
          <p role="alert" className="mb-2 rounded-xl bg-vermilion/10 px-3 py-2 text-[13px] text-vermilion" data-testid="planner-error">
            {error}
          </p>
        )}

        {!isCand && dayItems.length > 1 && (
          <div className="mb-1 flex justify-end">
            <button type="button" className="press min-h-11 px-2 text-[13px] font-medium text-ink-2 underline underline-offset-2" onClick={() => apply(sortByTime(draft, tab), t.sortedByTime)} data-testid="sort-time">
              {t.sortByTime}
            </button>
          </div>
        )}

        {isCand ? (
          dayItems.length === 0 ? (
            <p className="py-8 text-center text-[13.5px] leading-relaxed text-ink-2" data-testid="candidates-empty">
              {t.candidatesEmpty}
            </p>
          ) : (
            <ul data-testid="planner-list">{dayItems.map((it, i, list) => row(it, i, list))}</ul>
          )
        ) : dayItems.length === 0 ? (
          <p className="py-8 text-center text-[13.5px] text-ink-2">{t.noItems}</p>
        ) : (
          <div data-testid="planner-list">
            {PERIODS.map((p) => {
              const inP = dayItems.filter((x) => x.period === p);
              if (inP.length === 0) return null;
              return (
                <section key={p} className="mt-2" data-period={p}>
                  <h3 className="px-1 pt-2 text-[12px] font-semibold text-ink-3">{at.periods[p]}</h3>
                  <ul>{inP.map((it) => row(it, dayItems.indexOf(it), dayItems))}</ul>
                </section>
              );
            })}
          </div>
        )}

        {/* 共有・履歴・非公開情報（未保存の変更があるときは先に保存） */}
        <div className="mt-8 grid grid-cols-3 gap-2 border-t border-hair pt-4">
          {(
            [
              ["share", t.share],
              ["history", t.history],
              ["private", t.privateTitle],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => (dirty && k !== "private" ? setError(t.unsavedTitle) : openEditor({ kind: k }))}
              className="press min-h-11 rounded-2xl border border-hair bg-surface px-2 text-[12.5px] font-semibold leading-tight"
              data-testid={`planner-${k}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 予定の追加方法 */}
      {adding && (
        <BottomSheet open onClose={() => setAdding(false)} labelledBy="add-title" testId="add-menu">
          <div className="px-5 pt-7">
            <h2 id="add-title" className="text-[18px] font-semibold">
              {isCand ? t.saveCandidate : t.addItem}
            </h2>
            <div className="mt-4 grid gap-2">
              {(
                [
                  ["guide", t.fromGuide],
                  ["free", t.freeInput],
                  ["maps", t.fromMaps],
                ] as const
              ).map(([k, label]) => (
                <Btn
                  key={k}
                  className="justify-start"
                  onClick={() => {
                    setAdding(false);
                    setEditor({
                      kind: "new",
                      date: isCand ? DAY_META[0].date : tab,
                      placement: isCand ? "candidate" : "scheduled",
                      ...(k === "free" ? {} : { preset: k }),
                    });
                  }}
                  testId={`add-${k}`}
                >
                  {label}
                </Btn>
              ))}
            </div>
          </div>
        </BottomSheet>
      )}

      {/* 予定ごとの操作 */}
      {menuItem && (
        <BottomSheet open onClose={() => setMenu(null)} labelledBy="menu-title" testId="row-menu-sheet">
          <ItemMenu
            item={menuItem}
            lang={lang}
            onEdit={() => {
              setMenu(null);
              setEditor({ kind: "edit", id: menuItem.id });
            }}
            onOp={(r, msg) => apply(r, msg) && setMenu(null)}
            draft={draft}
            onAsk={(a) => setAsk(a)}
            onShift={() => {
              setMenu(null);
              setShiftId(menuItem.id);
            }}
            onMoved={(d) => {
              setMenu(null);
              setTab(d);
              setFlash(menuItem.id);
            }}
          />
        </BottomSheet>
      )}

      {editor && (
        <ItemEditor
          body={draft}
          mode={editor}
          onClose={() => setEditor(null)}
          onDone={(next, id) => {
            setDraft(next);
            setEditor(null);
            setError(null);
            const it = next.items.find((x) => x.id === id);
            if (it) {
              setTab(it.placement === "candidate" ? "candidates" : it.date);
              setFlash(id);
            }
          }}
        />
      )}

      {shiftId && (
        <ShiftSheet
          body={draft}
          itemId={shiftId}
          onClose={() => setShiftId(null)}
          onApply={(next) => {
            setDraft(next);
            setShiftId(null);
          }}
        />
      )}

      <Confirm
        open={ask?.kind === "unlock"}
        title={t.unlockTitle}
        body={t.unlockBody}
        ok={t.unlock}
        cancel={t.cancel}
        onOk={() => {
          if (ask?.kind === "unlock") apply(setLock(draft, ask.id, false));
          setAsk(null);
          setMenu(null);
        }}
        onCancel={() => setAsk(null)}
        testId="confirm-unlock"
      />
      <Confirm
        open={ask?.kind === "delete"}
        title={t.deleteTitle}
        body={t.deleteBody}
        ok={t.delete}
        cancel={t.cancel}
        danger
        onOk={() => {
          if (ask?.kind === "delete") apply(deleteItem(draft, ask.id));
          setAsk(null);
          setMenu(null);
        }}
        onCancel={() => setAsk(null)}
        testId="confirm-delete"
      />
      <Confirm
        open={ask?.kind === "cancel"}
        title={t.cancelTitle}
        body={t.cancelBody}
        ok={t.cancelItem}
        cancel={t.back}
        danger
        onOk={() => {
          if (ask?.kind === "cancel") apply(setState(draft, ask.id, "cancelled"));
          setAsk(null);
          setMenu(null);
        }}
        onCancel={() => setAsk(null)}
        testId="confirm-cancel"
      />
      <Confirm
        open={ask?.kind === "unsaved"}
        title={t.unsavedTitle}
        body={t.unsavedBody}
        ok={t.discard}
        cancel={t.keepEditing}
        danger
        onOk={() => {
          saveDraft(browserKV(), null);
          setEditingDirty(false);
          setAsk(null);
          onClose();
        }}
        onCancel={() => setAsk(null)}
        testId="confirm-unsaved"
      />
      <Confirm
        open={ask?.kind === "warn"}
        title={t.warnTitle}
        ok={t.saveAnyway}
        cancel={t.fix}
        onOk={() => {
          setAsk(null);
          warnAck.current = true;
          save();
        }}
        onCancel={() => setAsk(null)}
        testId="confirm-warn"
      >
        <ul className="mt-2 max-h-[40svh] space-y-1.5 overflow-y-auto text-[13.5px] leading-relaxed text-ink-2" data-testid="warn-list">
          {ask?.kind === "warn" && ask.list.map((x, i) => <li key={i}>⚠ {x}</li>)}
        </ul>
      </Confirm>
      <Confirm
        open={ask?.kind === "external"}
        title={t.warnTitle}
        body={t.externalChanged}
        ok={t.overwrite}
        cancel={t.reloadLatest}
        onOk={() => {
          setAsk(null);
          save(true);
        }}
        onCancel={() => {
          const latest = getTripState().plan;
          setBase(latest);
          setDraft(bodyOf(latest));
          saveDraft(browserKV(), null);
          setAsk(null);
        }}
        testId="confirm-external"
      />
      <Confirm
        open={ask?.kind === "draft"}
        title={t.unsavedTitle}
        body={ask?.kind === "draft" ? t.draftFound(stamp(ask.draft.at)) : ""}
        ok={t.draftResume}
        cancel={t.draftDrop}
        onOk={() => {
          if (ask?.kind === "draft") {
            // 下書きの元の版を基準にする（保存時に、その後の保存と食い違えば確認を出す）
            const cur = getTripState().plan;
            setBase(ask.draft.baseRevision === cur.revisionId ? cur : { ...cur, revisionId: ask.draft.baseRevision });
            setDraft(bodyOf(ask.draft.plan));
          }
          setAsk(null);
          setDraftChecked(true);
        }}
        onCancel={() => {
          saveDraft(browserKV(), null);
          setAsk(null);
          setDraftChecked(true);
        }}
        testId="confirm-draft"
      />
      <Confirm
        open={ask?.kind === "save-error"}
        title={t.err.invalid}
        body={ask?.kind === "save-error" ? ask.text : ""}
        ok={t.err.retry}
        cancel={t.err.backup}
        onOk={() => {
          setAsk(null);
          save(true);
        }}
        onCancel={() => {
          downloadPlan({ ...base, ...draft, updatedAt: new Date().toISOString() });
          setAsk(null);
        }}
        testId="confirm-save-error"
      />
    </FullScreen>
  );
}

/** 予定ごとの操作メニュー */
function ItemMenu({
  item,
  lang,
  draft,
  onEdit,
  onOp,
  onAsk,
  onShift,
  onMoved,
}: {
  item: ScheduleItem;
  lang: "ja" | "ko";
  draft: Body;
  onEdit: () => void;
  onOp: (r: OpResult, msg?: string) => void;
  onAsk: (a: Ask) => void;
  onShift: () => void;
  onMoved: (date: string) => void;
}) {
  const t = PT[lang];
  const isCand = item.placement === "candidate";
  const other = DAY_META.filter((d) => isCand || d.date !== item.date);
  return (
    <div className="px-5 pt-7">
      <p className="text-[12.5px] text-ink-3">{isCand ? t.candidates : dayLabel(item.date, lang)}</p>
      <h2 id="menu-title" className="mt-0.5 text-[18px] font-semibold">
        {itemName(item, lang)}
      </h2>
      {item.locked && (
        <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-ink-2">
          <IconLock />
          {t.lockedHint}
        </p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Btn className="col-span-2" primary onClick={onEdit} testId="menu-edit">
          {t.details}
        </Btn>
        <Btn
          disabled={item.state === "cancelled"}
          onClick={() => onOp(setState(draft, item.id, item.state === "completed" ? "pending" : "completed"))}
          testId="menu-complete"
        >
          {item.state === "completed" ? t.uncomplete : t.complete}
        </Btn>
        <Btn
          disabled={item.locked || item.state === "completed"}
          onClick={() => (item.state === "cancelled" ? onOp(setState(draft, item.id, "pending")) : onAsk({ kind: "cancel", id: item.id }))}
          testId="menu-cancel"
        >
          {item.state === "cancelled" ? t.uncancel : t.cancelItem}
        </Btn>
        <Btn onClick={() => (item.locked ? onAsk({ kind: "unlock", id: item.id }) : onOp(setLock(draft, item.id, true)))} testId="menu-lock">
          <IconLock open={item.locked} />
          {item.locked ? t.unlock : t.lock}
        </Btn>
        <Btn onClick={() => onOp(duplicateItem(draft, item.id, newId("i-")))} testId="menu-duplicate">
          {t.duplicate}
        </Btn>
        {!isCand && (
          <>
            <Btn onClick={onShift} testId="menu-shift">
              {t.shift}
            </Btn>
            <Btn disabled={item.locked} onClick={() => onOp(toCandidate(draft, item.id))} testId="menu-to-candidate">
              {t.toCandidate}
            </Btn>
          </>
        )}
      </div>
      <p className="mt-4 text-[12.5px] font-semibold text-ink-2">{isCand ? t.restore : t.moveDay}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5" data-testid="menu-dates">
        {other.map((d) => (
          <Btn
            key={d.date}
            disabled={item.locked}
            onClick={() => {
              const r = isCand ? fromCandidate(draft, item.id, { date: d.date }) : moveToDate(draft, item.id, d.date);
              onOp(r);
              if (r.ok) onMoved(d.date);
            }}
            testId={`menu-date-${d.date}`}
          >
            {dayLabel(d.date, lang)}
          </Btn>
        ))}
      </div>
      <Btn className="mt-5 w-full" danger disabled={item.locked} onClick={() => onAsk({ kind: "delete", id: item.id })} testId="menu-delete">
        {t.delete}
      </Btn>
    </div>
  );
}
