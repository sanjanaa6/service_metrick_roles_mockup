import { AxiosError } from "axios";
import api from "@/config/axios-instance";

export type IncentiveRate = { roleId: number; submoduleId: number; amount: number };

export type IncentivePlan = {
  id: number;
  versionCode: string;
  effectiveFrom: string;
  note: string | null;
  createdAt: string;
  deactivatedAt: string | null;
  state: "active" | "inactive";
  rates: IncentiveRate[];
};

export type IncentiveSwitchRow = {
  id: number;
  branchId: number;
  branchName: string;
  zoneId: number | null;
  zoneName: string | null;
  dealershipId: number | null;
  dealershipName: string | null;
  moduleId: number | null;
  submoduleId: number;
  submoduleName: string;
  moduleName: string | null;
  incentiveEnabled: boolean;
};

export type IncentiveSchedule = { enabled: boolean; dayOfMonth: number };

export type CreateIncentivePlanInput = {
  effective_from: string;
  note?: string;
  rates: { role_id: number; submodule_id: number; amount: number }[];
};

type Envelope<T> = { success: boolean; data: T; message?: string };
type CursorEnvelope<T> = Envelope<T[]> & { nextCursor?: string | null };

export async function call<T>(run: () => Promise<{ data: Envelope<T> }>, fallback: string): Promise<T> {
  return withApiError(async () => {
    const { data } = await run();
    if (data?.success === false) throw new Error(data.message || fallback);
    return data.data;
  }, fallback);
}

async function withApiError<T>(run: () => Promise<T>, fallback: string): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof AxiosError) {
      throw new Error((error.response?.data as { message?: string })?.message || fallback);
    }
    throw error;
  }
}

// These endpoints retain the original array envelope for older clients.
function getCursorBatch<T>(path: string, params: object, fallback: string, signal?: AbortSignal) {
  return call(
    () => api.get<CursorEnvelope<T>>(path, { params, signal }).then(({ data }) => ({
      data: { ...data, data: { rows: data.data, cursor: data.nextCursor ?? null } },
    })),
    fallback,
  );
}

export type IncentivePlanHistory = Pick<IncentivePlan, "id" | "versionCode" | "effectiveFrom" | "deactivatedAt">;
export const getIncentivePlans = (cursor?: string) =>
  getCursorBatch<IncentivePlanHistory>("/incentives/plans", { view: "history", cursor }, "Failed to load plans");

export const getActiveIncentivePlan = () =>
  call<IncentivePlan | null>(() => api.get("/incentives/plans/active"), "Failed to load the active plan");

export const createIncentivePlan = (input: CreateIncentivePlanInput) =>
  call<{ id: number; versionCode: string }>(() => api.post("/incentives/plans", input), "Failed to create plan");

export const updateIncentivePlan = (id: number, input: Partial<CreateIncentivePlanInput>) =>
  call<{ id: number }>(() => api.put(`/incentives/plans/${id}`, input), "Failed to update plan");

export const deleteIncentivePlan = (id: number) =>
  call<null>(() => api.delete(`/incentives/plans/${id}`), "Failed to delete plan");

export const deactivateIncentivePlan = (id: number) =>
  call<null>(() => api.post(`/incentives/plans/${id}/deactivate`), "Failed to deactivate plan");

export const getIncentiveSwitches = (cursor?: string, search?: string, signal?: AbortSignal) =>
  getCursorBatch<IncentiveSwitchRow>("/incentives/switches", { view: "grid", cursor, search }, "Failed to load switches", signal);

export const getSwitchChoices = () =>
  call<{ kind: "branch" | "zone" | "dealership" | "module" | "category"; id: number; name: string }[]>(
    () => api.get("/incentives/switches", { params: { view: "choices" } }), "Failed to load switch options",
  );

export const setIncentiveSwitches = (input: {
  enabled: boolean;
  scope: {
    branch_ids?: number[];
    dealership_id?: number;
    zone_id?: number;
    module_id?: number;
    submodule_ids?: number[];
  };
}) => call<{ changed: number }>(() => api.put("/incentives/switches", input), "Failed to update switches");

export const getIncentiveSchedule = () =>
  call<IncentiveSchedule>(() => api.get("/incentives/schedule"), "Failed to load schedule");

export const setIncentiveSchedule = (input: { enabled: boolean; day_of_month: number }) =>
  call<IncentiveSchedule>(() => api.put("/incentives/schedule", input), "Failed to save schedule");

// ---------------------------------------------------------------- payouts

export type IncentiveStatus =
  | "to_be_paid"
  | "requested"
  | "approved"
  | "rejected"
  | "payment_waiting"
  | "paid";

export type IncentiveFilter = {
  from?: string;
  to?: string;
  date_type?: "lead" | "qualified";
  branch_id?: number;
  status?: string;
  search?: string;
};

export type IncentiveSummary = {
  byStatus: Record<IncentiveStatus, { count: number; amount: number }>;
};

export type IncentiveUserRow = {
  userId: number;
  name: string;
  empId: string | null;
  branches: { id: number; name: string }[];
  total: number;
  status: IncentiveStatus | "mixed";
  categories: {
    submoduleId: number;
    name: string;
    qualifiedCount: number;
    amount: number;
    statusCounts: Partial<Record<IncentiveStatus, number>>;
  }[];
};

export type IncentiveItem = {
  id: number;
  leadId: number;
  vehicleNumber: string | null;
  category: string;
  amount: number;
  status: IncentiveStatus;
  paymentRequestId: string | null;
  leadCreatedAt: string;
  qualifiedAt: string;
  rejectionReason?: string | null;
};

export type IncentiveRequest = {
  paymentRequestId: string;
  userId: number;
  name: string;
  empId: string | null;
  periodFrom: string;
  periodTo: string;
  grossTotal: number;
  submittedBy: number;
  submittedAt: string;
  submitComment: string;
  decisionNote: string | null;
  /** statuses of the request's live rows; a request can hold mixed outcomes */
  statuses: IncentiveStatus[];
  byStatus: Partial<IncentiveSummary["byStatus"]>;
  taxAmount: number | null;
  netAmount: number | null;
  settlementStatus: "partially_paid" | "paid" | null;
  cashPaid: number | null;
  deductionRecorded: number | null;
  outstandingAmount: number | null;
  legacySettlement: boolean;
};

export type PreparedRun = {
  id: number;
  runDate: string;
  periodFrom: string;
  periodTo: string;
  eligibleUsers: number;
  eligibleLeads: number;
  eligibleAmount: number;
};

export type SettlementField = "cash" | "date" | "reference" | "requestId" | "userId" | "empId" | "gross" | "deduction" | "employeeName" | "transferStatus";
export type SettlementColumns = Partial<Record<SettlementField, number>>;
export type SettlementMapping = { name: string; headers: Partial<Record<SettlementField, string>> };
export type SettlementArchive = { id: string; sheet: string; archivedAt: string };
export type SettlementMappingSnapshot = {
  dateFormat: SettlementDateFormat;
  columns: Partial<Record<SettlementField, { index: number; letter: string; header: string }>>;
};
export type SettlementWorkbook = {
  sheets: string[];
  sheet: string | null;
  columns: { index: number; letter: string; header: string; samples: string[]; textDateSample?: string }[];
  suggested: SettlementColumns;
  statusColumns?: number[];
  archivedMapping?: SettlementMappingSnapshot;
};
export type SettlementTarget = {
  requestId: string;
  userId: number;
  name: string;
  empId: string | null;
  periodFrom: string;
  periodTo: string;
  gross: number;
  cash: number;
  deduction: number;
  approvedOn: string | null;
};
export type SettlementLink = { rowNumber: number; requestId: string; reason: string };
export type SettlementDateFormat = "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY/MM/DD" | "YYYY-MM-DD";
export type SettlementInput = { sheet: string; columns: SettlementColumns; links: SettlementLink[]; dateFormat?: SettlementDateFormat };
export type SettlementReviewRow = {
  rowNumber: number;
  source: Partial<Record<SettlementField, string>>;
  status: "ready" | "unmatched" | "invalid" | "recorded" | "skipped";
  message: string;
  cash: number | null;
  deduction: number | null;
  date: string;
  reference: string;
  target: SettlementTarget | null;
  manualReason: string | null;
  remainingBefore: number | null;
  remainingAfter: number | null;
};
export type SettlementResult = {
  cashPaise: number;
  recorded: { rowNumber: number; requestId: string; remaining: number }[];
  remaining: { rowNumber: number; status: SettlementReviewRow["status"] | "not_selected"; message: string }[];
};

export const getIncentiveSummary = (f: IncentiveFilter) =>
  call<IncentiveSummary>(() => api.get("/incentives/summary", { params: f }), "Failed to load summary");

export const getIncentiveUsers = (f: IncentiveFilter & { after_user_id?: number }) =>
  call<{ users: IncentiveUserRow[]; nextAfterUserId: number | null }>(
    () => api.get("/incentives/users", { params: f }),
    "Failed to load users",
  );

export const getIncentiveItems = (p: { user_id?: number; payment_request_id?: string; after_id?: number } & IncentiveFilter) =>
  call<{ items: IncentiveItem[]; nextAfterId: number | null }>(
    () => api.get("/incentives/items", { params: p }),
    "Failed to load line items",
  );

export const getIncentiveRequests = (status?: string, afterId?: string) =>
  call<{ requests: IncentiveRequest[]; nextAfterId: string | null }>(
    () => api.get("/incentives/requests", { params: { status, after_id: afterId } }),
    "Failed to load requests",
  );

export type AuditEntry = {
  key: string;
  at: string;
  category: "payout" | "file" | "config" | "access";
  actorId: number | null;
  actorName: string | null;
  action: string;
  fromStatus: string | null;
  reference: string | null;
  rows: number | null;
  amount: number | null;
  note: string | null;
  detail: unknown;
};

export const getAuditLog = (p: { category?: string; from?: string; to?: string; cursor?: string }) =>
  call<{ entries: AuditEntry[]; nextCursor: string | null }>(
    () => api.get("/incentives/audit", { params: p }),
    "Failed to load the audit log",
  );

export const getPreparedRuns = (cursor?: string) =>
  getCursorBatch<PreparedRun>("/incentives/runs", { cursor }, "Failed to load prepared periods");

export const dismissPreparedRun = (id: number) =>
  call<null>(() => api.post(`/incentives/runs/${id}/dismiss`), "Failed to dismiss run");

export type PayoutSelection = {
  user_ids: number[];
  /** pay a date range, everything outstanding, or only the picked incentives */
  from?: string;
  to?: string;
  all_outstanding?: boolean;
  ledger_ids?: number[];
  date_type: "lead" | "qualified";
  run_id?: number;
  status?: "to_be_paid" | "rejected";
};

export type PayoutReview = {
  reviewToken: string;
  from: string | null;
  to: string | null;
  count: number;
  grossTotal: number;
  people: { userId: number; count: number; grossTotal: number }[];
};

export const reviewIncentiveRequests = (input: PayoutSelection) =>
  call<PayoutReview>(() => api.post("/incentives/requests/preview", input), "Could not review these incentives");

export const submitIncentiveRequests = (input: PayoutSelection & { comment: string; review_token: string }) =>
  call<{ requests: { paymentRequestId: string; userId: number; grossTotal: number }[] }>(
    () => api.post("/incentives/requests", input),
    "Failed to submit",
  );

export const withdrawIncentiveRequest = (id: string) =>
  call<unknown>(() => api.post(`/incentives/requests/${encodeURIComponent(id)}/withdraw`), "Failed to withdraw");

export const decideIncentiveRequests = (input: {
  payment_request_ids: string[];
  action: "approve" | "reject";
  note?: string;
}) => call<unknown>(() => api.post("/incentives/decisions", input), "Failed to save decision");

export const markIncentivesSent = (payment_request_ids: string[]) =>
  call<unknown>(() => api.post("/incentives/payment-waiting", { payment_request_ids }), "Failed to update");

type PaymentImportStatus = {
  id: string;
  status: "queued" | "processing" | "ready" | "failed";
  expiresAt: string;
  workbook?: SettlementWorkbook;
  error?: string;
};
type PaymentUploadSession = Omit<PaymentImportStatus, "status"> & {
  status: Exclude<PaymentImportStatus["status"], "failed"> | "uploading";
  received: number[];
};
const paymentImportsPath = "/incentives/settlements/imports";
const importPath = (id: string) => `${paymentImportsPath}/${encodeURIComponent(id)}`;
const PAYMENT_CHUNK_BYTES = 2 * 1024 * 1024;
const PAYMENT_FILE_LIMIT = 25 * 1024 * 1024;
const PAYMENT_UPLOAD_ERROR = "Could not upload the payment sheet. Check your connection and retry.";
const timedOut = (error: unknown) => error instanceof AxiosError &&
  (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT" || [408, 504].includes(error.response?.status ?? 0));
const retryable = (error: unknown) => timedOut(error) || (error instanceof AxiosError &&
  (error.code === "ERR_NETWORK" || [502, 503].includes(error.response?.status ?? 0)));
const alreadySubmitted = (error: unknown) => error instanceof AxiosError && error.response?.status === 409 &&
  (error.response.data as { code?: string } | undefined)?.code === "payment_import_already_submitted";

async function retryUploadRequest<T>(run: () => Promise<T>, signal: AbortSignal): Promise<T> {
  signal.throwIfAborted();
  try { return await run(); }
  catch (error) {
    signal.throwIfAborted();
    if (!retryable(error)) throw error;
    return run();
  }
}

async function uploadPaymentChunks(file: File, signal: AbortSignal, progress: (percent: number) => void) {
  if (!globalThis.crypto?.subtle) throw new Error("Resumable upload requires a secure connection (HTTPS).");
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  const sha256 = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const control = { signal, timeout: 15_000 };
  const fallback = "Workbook upload interrupted. Retry or reselect the same file to resume.";
  const { status, received: indexes, ...snapshot } = await call<PaymentUploadSession>(() => retryUploadRequest(
    () => api.post(`${paymentImportsPath}/uploads`, { size: file.size, sha256 }, control), signal), fallback);
  if (status !== "uploading") {
    progress(100);
    return { ...snapshot, status };
  }
  const path = importPath(snapshot.id);
  const received = new Set(indexes);
  return withApiError(async () => {
    let sent = indexes.reduce((total, i) => total + Math.min(PAYMENT_CHUNK_BYTES, file.size - i * PAYMENT_CHUNK_BYTES), 0);
    const show = (loaded = 0) => progress(Math.round(Math.min(file.size, sent + loaded) / file.size * 100));
    show();
    for (let start = 0, index = 0; start < file.size; start += PAYMENT_CHUNK_BYTES, index++) {
      if (received.has(index)) continue;
      const part = file.slice(start, start + PAYMENT_CHUNK_BYTES, "application/octet-stream");
      try {
        await retryUploadRequest(() => {
          show(); // On retry, base progress on the bytes acknowledged by the server.
          return api.put(`${path}/chunks/${index}`, part, {
            signal, timeout: 120_000, headers: { "Content-Type": "application/octet-stream" },
            onUploadProgress: ({ loaded }) => show(Math.min(loaded, part.size)),
          });
        }, signal);
      } catch (error) {
        if (!alreadySubmitted(error)) throw error;
        const current = await paymentImportStatus(snapshot.id, signal);
        progress(100);
        return current;
      }
      sent += part.size;
      show();
    }
    return call<PaymentImportStatus>(
      () => retryUploadRequest(() => api.post(`${path}/complete`, undefined, control), signal), fallback);
  }, fallback);
}

export const uploadPaymentImport = (file: File, signal: AbortSignal, progress: (percent: number) => void) => {
  if (file.size > PAYMENT_FILE_LIMIT) return Promise.reject(new Error("Choose a payment workbook no larger than 25 MiB."));
  if (file.size > PAYMENT_CHUNK_BYTES) return uploadPaymentChunks(file, signal, progress);
  const body = new FormData();
  body.append("file", file);
  return call<PaymentImportStatus>(() => retryUploadRequest(() => api.post(paymentImportsPath, body, {
    signal, timeout: 300_000,
    onUploadProgress: ({ loaded, total }) => { if (total) progress(Math.round(loaded / total * 100)); },
  }), signal).catch((error: unknown) => {
    if (timedOut(error))
      throw new Error("The workbook upload timed out. Retry the same file to reuse it if it already reached the server.");
    throw error;
  }), PAYMENT_UPLOAD_ERROR);
};
export const paymentImportStatus = (id: string, signal: AbortSignal) =>
  call<PaymentImportStatus>(() => api.get(importPath(id), { signal, timeout: 15_000 }), "Could not check the payment import. Try again.");
export const inspectPaymentImport = (id: string, sheet: string) =>
  call<SettlementWorkbook>(() => api.get(importPath(id), { params: { sheet } }), "Could not read the selected worksheet");

/** Uses the normal Authorization interceptor; native EventSource cannot set a bearer header. */
export async function waitForPaymentImport(id: string, signal: AbortSignal, onStatus: (status: PaymentImportStatus["status"]) => void) {
  const stream = new AbortController();
  const cancel = () => stream.abort();
  signal.addEventListener("abort", cancel, { once: true });
  let idle: ReturnType<typeof setTimeout> | undefined;
  const resetIdle = () => {
    clearTimeout(idle);
    idle = setTimeout(cancel, 45_000); // the API sends a heartbeat every 15 seconds
  };
  try {
    signal.throwIfAborted();
    resetIdle();
    const response = await api.get<ReadableStream<Uint8Array>>(`${importPath(id)}/events`, {
      headers: { Accept: "text/event-stream" }, adapter: "fetch", responseType: "stream", signal: stream.signal,
    });
    if (!String(response.headers["content-type"]).startsWith("text/event-stream")) throw new Error("Status stream unavailable");
    const reader = response.data.getReader();
    const decoder = new TextDecoder();
    try {
      let pending = "";
      let exhausted = false;
      while (!exhausted) {
        const { value, done } = await reader.read();
        if (done) break;
        resetIdle();
        pending += decoder.decode(value, { stream: true });
        if (pending.length > 8192) throw new Error("Invalid status stream");
        for (let split = pending.indexOf("\n\n"); split !== -1; split = pending.indexOf("\n\n")) {
          const frame = pending.slice(0, split);
          pending = pending.slice(split + 2);
          const data = frame.split("\n").find((line) => line.startsWith("data: "));
          if (!data) continue;
          const update = JSON.parse(data.slice(6)) as PaymentImportStatus;
          if (update.id !== id) continue;
          onStatus(update.status);
          if (update.status === "ready" || update.status === "failed") { exhausted = true; break; }
        }
      }
    } finally {
      void reader.cancel().catch(() => undefined);
    }
  } catch {
    // A gateway can buffer or close SSE. Make just one status request, never poll.
  } finally {
    clearTimeout(idle);
    signal.removeEventListener("abort", cancel);
    cancel();
  }
  signal.throwIfAborted();
  return paymentImportStatus(id, signal);
}
export const getSettlementArchives = (before?: string) =>
  call<{ archives: SettlementArchive[]; nextBefore: string | null }>(
    () => api.get("/incentives/settlements/archives", { params: { before } }), "Could not load archived worksheets");
export const inspectSettlementArchive = (id: string) =>
  call<SettlementWorkbook>(() => api.get(`/incentives/settlements/archives/${id}`), "Could not open archived worksheet");
export const downloadSettlementArchive = (id: string) =>
  blobCall(() => api.get(`/incentives/settlements/archives/${id}/raw`, { responseType: "blob" }));
export const getSettlementMappings = () =>
  call<SettlementMapping[]>(() => api.get("/incentives/settlements/mappings"), "Could not load saved mappings");
export const saveSettlementMapping = (input: SettlementMapping) =>
  call<SettlementMapping>(() => api.put("/incentives/settlements/mappings", input), "Could not save mapping");
export const searchSettlementRequests = (params: { q: string; userId?: string; empId?: string }) =>
  call<{ requests: SettlementTarget[]; hasMore: boolean }>(
    () => api.get("/incentives/settlements/candidates", { params }), "Could not find payment requests");
type SettlementSource = { importId: string } | { archiveId: string };
function settlementReview<T>(action: string, source: SettlementSource, input: SettlementInput, error: string) {
  const body = new FormData();
  body.append("review", JSON.stringify({ ...input, ...source }));
  return call<T>(() => api.post(`/incentives/settlements/${action}`, body), error);
}
export const previewPaymentSheet = (source: SettlementSource, input: SettlementInput) =>
  settlementReview<{ rows: SettlementReviewRow[]; token: string }>("preview", source, input, "Could not preview payment sheet");
export const confirmPaymentSheet = (source: SettlementSource, input: SettlementInput & { token: string; selectedRows: number[] }) =>
  settlementReview<SettlementResult>("confirm", source, input, "Could not confirm payment sheet");

export type PayoutDownload = { scope: "all" } | { scope: "selected"; ids: string[] };

export const downloadPayoutExcel = (target: PayoutDownload): Promise<Blob> => {
  if (target.scope === "selected" && !target.ids.length)
    return Promise.reject(new Error("Select an eligible payment request to download"));
  return blobCall(() =>
    api.post("/incentives/exports", target.scope === "selected" ? { payment_request_ids: target.ids } : {}, { responseType: "blob" }),
  );
};

/** Our payout sheet with made-up rows, for the payments team to see the format. */
export const downloadSamplePayoutExcel = (): Promise<Blob> =>
  blobCall(() => api.get("/incentives/exports/sample", { responseType: "blob" }));

const blobCall = async (run: () => Promise<{ data: unknown }>): Promise<Blob> => {
  try {
    const { data } = await run();
    return data as Blob;
  } catch (error) {
    if (error instanceof AxiosError && error.response?.data instanceof Blob) {
      const text = await error.response.data.text();
      try {
        throw new Error((JSON.parse(text) as { message?: string }).message || "Download failed");
      } catch (inner) {
        throw inner instanceof Error ? inner : new Error("Download failed");
      }
    }
    throw error;
  }
};

// ---------------------------------------------------------------- reports

export type ReportDimension = "overall" | "user" | "branch" | "branch-user" | "category";

export type ReportRow = {
  userId?: number | null;
  userName?: string | null;
  empId?: string | null;
  branchId?: number | null;
  branchName?: string | null;
  submoduleId?: number | null;
  categoryName?: string | null;
  leadsGenerated: number;
  qualified: number;
  earned: number;
  paid: number;
  awaitingPayment: number;
  inProgress: number;
  rejected: number;
};

export type PaymentReportRow = {
  paymentId: string;
  source: "transfer" | "legacy";
  paymentRequestId: string;
  userId: number;
  name: string;
  empId: string | null;
  payoutDate: string | null;
  amount: number | null;
  cashAmount: number | null;
  deductionAmount: number | null;
  approvedBy: string | null;
  taxAmount: number | null;
  netAmount: number | null;
  utr: string | null;
};

export type ReportTotals = Omit<ReportRow, "userId" | "userName" | "empId" | "branchId" | "branchName" | "submoduleId" | "categoryName">;

/** One batch of a report; ask again with nextCursor until it is null to get every row. `totals` comes with the first batch only. */
export const getIncentiveReport = (dimension: ReportDimension, f: IncentiveFilter, cursor?: string) =>
  call<{ dimension: ReportDimension; rows: ReportRow[]; nextCursor: string | null; totals: ReportTotals | null }>(
    () => api.get(`/incentives/reports/${dimension}`, { params: { ...f, cursor } }),
    "Failed to load report",
  );

export const downloadIncentiveReport = (dimension: ReportDimension, f: IncentiveFilter): Promise<Blob> =>
  blobCall(() => api.get(`/incentives/reports/${dimension}`, {
    params: { ...f, format: "xlsx" },
    responseType: "blob",
  }));

export const downloadIncentiveLedger = (f: IncentiveFilter): Promise<Blob> =>
  blobCall(() => api.get("/incentives/reports/ledger.xlsx", { params: f, responseType: "blob" }));

export const getPaymentReport = (f: { from?: string; to?: string; after_id?: string }) =>
  call<{ payments: PaymentReportRow[]; nextAfterId: string | null }>(
    () => api.get("/incentives/payments", { params: f }),
    "Failed to load payments",
  );
