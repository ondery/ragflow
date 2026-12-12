import {
  applyCanvasBackground,
  CanvasBackgroundSetting,
  useDraftCanvasBackground,
} from '@/components/canvas/canvas-background';

export const WidgetSettingsGlobalKey = 'sys.widget_settings';

let graphOwnerId: string | null = null;
let activeAgentId: string | undefined;
let backgroundAttempt = 0;
const restoring = new Set<string>();
const unsettled = new Map<string, number>();
const confirmedUpdateTime = new Map<string, number>();
const restoredBase = new Map<string, Record<string, unknown>>();
const widgetSettings = new Map<string, Record<string, unknown>>();
const keepLocalBackground = new Set<string>();

export function resetDraftSessionForTests(): void {
  graphOwnerId = null;
  activeAgentId = undefined;
  backgroundAttempt = 0;
  restoring.clear();
  unsettled.clear();
  confirmedUpdateTime.clear();
  restoredBase.clear();
  widgetSettings.clear();
  keepLocalBackground.clear();
}

export function setGraphOwner(canvasId: string | null): void {
  graphOwnerId = canvasId;
}

export function getGraphOwner(): string | null {
  return graphOwnerId;
}

export function setActiveAgentId(canvasId: string | undefined): void {
  activeAgentId = canvasId;
}

export function getActiveAgentId(): string | undefined {
  return activeAgentId;
}

/** The shared graph store belongs to this canvas, or no other canvas owns it. */
export function graphBelongsToCanvas(canvasId: string): boolean {
  if (graphOwnerId && graphOwnerId !== canvasId) return false;
  if (activeAgentId && activeAgentId !== canvasId) return false;
  return true;
}

export function imageSelectionStillOnCanvas(startedOn?: string): boolean {
  return Boolean(startedOn) && activeAgentId === startedOn;
}

export function beginCanvasRestore(canvasId: string): void {
  restoring.add(canvasId);
  keepLocalBackground.delete(canvasId);
}

export function endCanvasRestore(canvasId: string): void {
  restoring.delete(canvasId);
}

export function isCanvasRestoring(canvasId: string): boolean {
  return restoring.has(canvasId);
}

export function setRestoredDraftBase(
  canvasId: string,
  dsl: Record<string, unknown>,
): void {
  restoredBase.set(canvasId, dsl);
}

export function getRestoredDraftBase(
  canvasId: string,
): Record<string, unknown> | undefined {
  return restoredBase.get(canvasId);
}

export function clearRestoredDraftBase(canvasId: string): void {
  restoredBase.delete(canvasId);
}

export function keepLocalBackgroundAfterRestore(canvasId: string): void {
  keepLocalBackground.add(canvasId);
}

export function consumeKeepLocalBackground(canvasId: string): boolean {
  return keepLocalBackground.delete(canvasId);
}

export function beginDraftSave(canvasId: string): void {
  unsettled.set(canvasId, (unsettled.get(canvasId) ?? 0) + 1);
}

export function endDraftSave(canvasId: string): void {
  const next = (unsettled.get(canvasId) ?? 1) - 1;
  if (next <= 0) unsettled.delete(canvasId);
  else unsettled.set(canvasId, next);
}

export function hasUnsettledDraftSave(canvasId: string): boolean {
  return (unsettled.get(canvasId) ?? 0) > 0;
}

export function nextBackgroundAttempt(): number {
  backgroundAttempt += 1;
  return backgroundAttempt;
}

export function noteConfirmedDraft(canvasId: string, updateTime: number): void {
  const current = confirmedUpdateTime.get(canvasId) ?? 0;
  if (updateTime >= current) confirmedUpdateTime.set(canvasId, updateTime);
}

export function isDetailOlderThanConfirmed(
  canvasId: string,
  updateTime: unknown,
): boolean {
  const confirmed = confirmedUpdateTime.get(canvasId);
  if (confirmed == null || typeof updateTime !== 'number') return false;
  return updateTime < confirmed;
}

export function rememberWidgetSettings(
  canvasId: string,
  settings: object,
): void {
  widgetSettings.set(canvasId, settings as Record<string, unknown>);
}

export function overlayDraftFields<
  T extends { globals?: Record<string, unknown> | null },
>(canvasId: string, dsl: T): T {
  const setting: CanvasBackgroundSetting | undefined =
    useDraftCanvasBackground.getState().settings[canvasId];
  const withBackground = setting ? applyCanvasBackground(dsl, setting) : dsl;
  const widgets = widgetSettings.get(canvasId);
  if (!widgets) return withBackground;
  return {
    ...withBackground,
    globals: {
      ...(withBackground.globals ?? {}),
      [WidgetSettingsGlobalKey]: widgets,
    },
  };
}
