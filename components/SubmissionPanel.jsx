"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, cx } from "./Icon";
import { saveFile } from "../lib/storage";

const ACCEPTED = ".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf";
const VALID_MIME = ["image/png", "image/jpeg", "application/pdf"];
const MAX_BYTES = 10 * 1024 * 1024;
const FILE_TYPES = new Set(["design", "file", "proto", "board", "slides", "deck"]);
const KEY_RE = /^[0-9a-zA-Z]{22,128}$/;
const NODE_RE = /^\d+-\d+$/;

const COPY = {
  invalidType: "That file type isn't supported. Upload a PNG, JPG or PDF.",
  tooLarge: "That file is over 10 MB. Try a smaller export.",
  invalidLink:
    "That doesn't look like a Figma design link. Paste a link like https://www.figma.com/design/...",
  previewWarning:
    "We could read the link but couldn't load a preview. You can still submit.",
  network: "Something went wrong on our side. Try again.",
  success: "Your design has been submitted successfully.",
};

const primaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-red px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-red-dark active:translate-y-px disabled:cursor-not-allowed disabled:bg-[#EDE9E8] disabled:text-disabled";

const secondaryButton =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition-colors duration-150 hover:border-brand-red hover:text-brand-red";

const linkButton =
  "text-sm font-semibold text-link underline underline-offset-4 hover:decoration-2";

const alertBase = "mt-4 flex items-start gap-2 rounded-lg border p-3 text-sm";
const alertErrorClass = cx(alertBase, "border-[#F3C5C5] bg-[#FEF2F2] text-error");
const alertWarningClass = cx(alertBase, "border-[#E8CF8E] bg-gold-tint text-[#7C4A0C]");

function validateFile(file) {
  const byName = /\.(png|jpe?g|pdf)$/i.test(file.name);
  const byType = VALID_MIME.includes(file.type);
  if (!byName && !byType) return COPY.invalidType;
  if (file.size > MAX_BYTES) return COPY.tooLarge;
  return "";
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function parseFigmaLink(value, embedHost) {
  let url;

  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const host = url.hostname.toLowerCase();
  if (host !== "figma.com" && !host.endsWith(".figma.com")) return null;

  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length < 2) return null;

  const fileType = parts[0].toLowerCase();
  if (!FILE_TYPES.has(fileType)) return null;

  if (!KEY_RE.test(parts[1])) return null;

  let fileKey = parts[1];

  if (parts[2] && parts[2].toLowerCase() === "branch") {
    if (!KEY_RE.test(parts[3] || "")) return null;
    fileKey = parts[3];
  }

  let nodeId = null;

  if (url.searchParams.has("node-id")) {
    const candidate = url.searchParams.get("node-id");
    if (!NODE_RE.test(candidate || "")) return null;
    nodeId = candidate;
  }

  const query = new URLSearchParams();
  query.set("embed-host", embedHost);

  if (nodeId) query.set("node-id", nodeId);

  const mode = url.searchParams.get("m") || url.searchParams.get("mode");
  if (mode === "dev") query.set("mode", "dev");

  return {
    fileType,
    fileKey,
    nodeId,
    nodeIdColon: nodeId ? nodeId.replace("-", ":") : null,
    embedUrl: `https://embed.figma.com/${fileType}/${fileKey}?${query.toString()}`,
  };
}

export function SubmissionPanel({
  assignmentId = "general",
  assignmentTitle = "General design submission",
}) {
  const [mode, setMode] = useState("upload");
  const [phase, setPhase] = useState("idle");
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedLink, setSelectedLink] = useState(null);
  const [fileError, setFileError] = useState("");
  const [linkError, setLinkError] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [validationStep, setValidationStep] = useState(0);
  const [previewState, setPreviewState] = useState("idle");
  const [previewKey, setPreviewKey] = useState(0);
  const [networkError, setNetworkError] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [busy, setBusy] = useState(false);

  const timers = useRef([]);
  const announceTimer = useRef(null);
  const generation = useRef(0);
  const objectUrl = useRef(null);
  const embedHost = useRef(null);
  const demoNetwork = useRef(false);
  const dragDepth = useRef(0);

  const fileInputRef = useRef(null);
  const figmaInputRef = useRef(null);
  const fileAlertRef = useRef(null);
  const linkAlertRef = useRef(null);
  const networkAlertRef = useRef(null);
  const dropzoneRef = useRef(null);
  const tabRefs = useRef({});

  const schedule = useCallback((fn, ms) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const announce = useCallback((message) => {
    if (announceTimer.current) clearTimeout(announceTimer.current);
    setAnnouncement("");
    announceTimer.current = setTimeout(() => setAnnouncement(message), 30);
  }, []);

  const focusLater = useCallback((ref) => {
    setTimeout(() => ref.current?.focus(), 0);
  }, []);

  const getEmbedHost = () => {
    if (!embedHost.current) {
      embedHost.current = `mock-hackathon-${Math.random().toString(36).slice(2, 9)}`;
    }

    return embedHost.current;
  };

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("state") === "network") {
      demoNetwork.current = true;
    }

    return () => {
      clearTimers();

      if (announceTimer.current) clearTimeout(announceTimer.current);
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, [clearTimers]);

  useEffect(() => {
    if (mode !== "figma" || !selectedLink || previewState !== "loading") return;

    const timer = setTimeout(() => {
      setPreviewState("unavailable");
      announce(COPY.previewWarning);
    }, 8000);

    return () => clearTimeout(timer);
  }, [mode, selectedLink, previewKey, previewState, announce]);

  const resetTransient = () => {
    generation.current += 1;
    clearTimers();
    setDragActive(false);
    dragDepth.current = 0;
    setFileError("");
    setLinkError("");
    setNetworkError(false);
    setValidationStep(0);
    setBusy(false);
    setPreviewState("idle");
    setPreviewKey((n) => n + 1);
  };

  const switchMode = (next) => {
    if (next === mode || busy) return;

    const hasSource =
      next === "upload" ? Boolean(selectedFile) : Boolean(selectedLink);

    resetTransient();
    setMode(next);
    setPhase(hasSource ? "ready" : "idle");

    announce(
      next === "upload"
        ? "Upload a file mode."
        : "Paste a Figma link mode."
    );

    schedule(() => tabRefs.current[next]?.focus(), 0);
  };

  const onTabKeyDown = (event) => {
    const order = ["upload", "figma"];
    const index = order.indexOf(mode);
    let next = null;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = order[(index + 1) % 2];
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = order[(index + 1) % 2];
    } else if (event.key === "Home") {
      next = order[0];
    } else if (event.key === "End") {
      next = order[1];
    }

    if (next) {
      event.preventDefault();
      switchMode(next);
    }
  };

  const acceptFile = (file) => {
    if (!file || busy) return;

    const error = validateFile(file);

    if (error) {
      setFileError(error);
      setPhase(selectedFile ? "ready" : "idle");
      announce(error);
      focusLater(fileAlertRef);
      return;
    }

    setFileError("");

    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);

    const isImage =
      /^image\//.test(file.type) && /\.(png|jpe?g)$/i.test(file.name);

    const previewUrl = isImage ? URL.createObjectURL(file) : null;

    objectUrl.current = previewUrl;

    setSelectedFile({ file, previewUrl, isImage });
    setSelectedLink(null);
    setPreviewState("idle");
    setPhase("reading");
    setBusy(true);

    announce("Uploading your design…");

    schedule(() => {
      setPhase("ready");
      setBusy(false);
      announce("Design ready for evaluation.");
    }, 700);
  };

  const onFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    acceptFile(file);
  };

  const onDragEnter = (event) => {
    event.preventDefault();
    if (busy) return;

    const wasIdle = dragDepth.current === 0;

    dragDepth.current += 1;
    setDragActive(true);

    if (wasIdle) announce("Drop to attach");
  };

  const onDragOver = (event) => {
    event.preventDefault();

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "copy";
    }
  };

  const onDragLeave = (event) => {
    event.preventDefault();

    dragDepth.current -= 1;

    if (dragDepth.current <= 0) {
      dragDepth.current = 0;
      setDragActive(false);
    }
  };

  const onDrop = (event) => {
    event.preventDefault();
    dragDepth.current = 0;
    setDragActive(false);
    acceptFile(event.dataTransfer?.files?.[0]);
  };

  const onDropzoneClick = (event) => {
    if (
      busy ||
      event.target.closest("label") ||
      event.target.closest("input")
    ) {
      return;
    }

    fileInputRef.current?.click();
  };

  const previewLink = () => {
    if (busy) return;

    const parsed = parseFigmaLink(
      figmaInputRef.current?.value || "",
      getEmbedHost()
    );

    if (!parsed) {
      setLinkError(COPY.invalidLink);
      setSelectedLink(null);
      setPreviewState("idle");
      announce(COPY.invalidLink);
      focusLater(linkAlertRef);
      return;
    }

    setLinkError("");

    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = null;
    }

    setSelectedFile(null);
    setSelectedLink(parsed);
    setPhase("reading");
    setBusy(true);
    setPreviewState("loading");
    setPreviewKey((n) => n + 1);

    announce("Uploading your design…");

    schedule(() => {
      setPhase("ready");
      setBusy(false);
      announce("Design ready for evaluation.");
    }, 700);
  };

  const retryPreview = () => {
    setPreviewState("loading");
    setPreviewKey((n) => n + 1);
    announce("Loading preview…");
  };

  const resetActiveSource = () => {
    resetTransient();

    if (mode === "upload") {
      if (objectUrl.current) {
        URL.revokeObjectURL(objectUrl.current);
        objectUrl.current = null;
      }

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      focusLater(dropzoneRef);
    } else {
      setSelectedLink(null);

      if (figmaInputRef.current) {
        figmaInputRef.current.value = "";
      }

      focusLater(figmaInputRef);
    }

    setPhase("idle");
    announce("Ready for another design.");
  };

  const evaluate = () => {
    if (busy || phase === "idle" || phase === "reading") return;

    if (phase === "success") {
      resetActiveSource();
      return;
    }

    const source = mode === "upload" ? selectedFile : selectedLink;
    if (!source) return;

    const token = generation.current;

    setNetworkError(false);
    setValidationStep(0);
    setPhase("validating");
    setBusy(true);

    announce("Validating your submission…");

    [450, 900, 1350].forEach((delay, index) => {
      schedule(() => {
        if (token === generation.current) {
          setValidationStep(index + 1);
        }
      }, delay);
    });

    schedule(async () => {
      if (token !== generation.current) return;

      if (demoNetwork.current) {
        demoNetwork.current = false;
        setBusy(false);
        setNetworkError(true);
        setPhase("ready");
        announce(COPY.network);
        focusLater(networkAlertRef);
        return;
      }

      try {
        const session = JSON.parse(
          sessionStorage.getItem("studentSession") || "null"
        );

        if (!session) {
          throw new Error("Please log in before submitting.");
        }

        const submissionId = crypto.randomUUID();

        if (mode === "upload") {
          await saveFile(submissionId, selectedFile.file);
        }

        const record = {
          id: submissionId,
          studentId: session.id,
          assignmentId,
          assignmentTitle,
          sourceType: mode,
          fileId: mode === "upload" ? submissionId : null,
          fileName: mode === "upload" ? selectedFile.file.name : null,
          figmaUrl: mode === "figma" ? selectedLink.embedUrl : null,
          submittedAt: new Date().toISOString(),
          status: "Submitted",
          approved: false,
        };

        const previous = JSON.parse(
          localStorage.getItem("submissions") || "[]"
        );

        localStorage.setItem(
          "submissions",
          JSON.stringify([...previous, record])
        );

        setBusy(false);
        setPhase("success");
        announce(COPY.success);
      } catch (error) {
        setBusy(false);
        setPhase("ready");
        setNetworkError(true);
        announce(error.message || "Could not save your submission.");
        focusLater(networkAlertRef);
      }
    }, 1800);
  };

  const activeSource = mode === "upload" ? selectedFile : selectedLink;

  const sourceName = selectedFile
    ? selectedFile.file.name
    : selectedLink?.fileKey || "";

  const sourceMeta = selectedFile
    ? formatSize(selectedFile.file.size)
    : selectedLink
      ? [
          selectedLink.fileType,
          selectedLink.nodeIdColon && `node ${selectedLink.nodeIdColon}`,
        ]
          .filter(Boolean)
          .join(" · ")
      : "";

  const validationLabels = [
    "Checking file type",
    "Reading design structure",
    "Preparing preview",
  ];

  return (
    <div className="mx-auto w-full max-w-[760px] rounded-[16px] border border-line bg-white p-5 shadow-panel sm:p-8">
      <h2
        id="submitHeadingPanel"
        className="text-[22px] leading-[30px] md:text-[26px] md:leading-[34px] lg:text-[32px] lg:leading-[40px]"
      >
        Submit your design
      </h2>

      <div
        role="tablist"
        aria-label="Submission method"
        className="mt-6 grid grid-cols-1 gap-1 rounded-lg bg-linen p-1 sm:grid-cols-2"
      >
        {[
          { id: "upload", label: "Upload a file", icon: "upload" },
          { id: "figma", label: "Paste a Figma link", icon: "link" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            id={`tab-${tab.id}`}
            role="tab"
            aria-controls={`panel-${tab.id}`}
            aria-selected={mode === tab.id}
            tabIndex={mode === tab.id ? 0 : -1}
            disabled={busy}
            ref={(node) => {
              tabRefs.current[tab.id] = node;
            }}
            onClick={() => switchMode(tab.id)}
            onKeyDown={onTabKeyDown}
            className={cx(
              "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60",
              mode === tab.id
                ? "bg-white text-brand-red shadow-card"
                : "text-body hover:text-ink"
            )}
          >
            <Icon name={tab.icon} size={18} />
            {tab.label}
          </button>
        ))}
      </div>

      <div
        id="panel-upload"
        role="tabpanel"
        aria-labelledby="tab-upload"
        tabIndex={0}
        hidden={mode !== "upload"}
        className="mt-6 focus:outline-none"
      >
        <div
          ref={dropzoneRef}
          onClick={onDropzoneClick}
          onDragEnter={onDragEnter}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={cx(
            "flex min-h-[200px] max-sm:min-h-[168px] flex-col items-center justify-center gap-2 rounded-card border-2 px-4 py-8 text-center transition-colors duration-150 focus-within:ring-2 focus-within:ring-focus",
            dragActive
              ? "border-solid border-brand-red bg-[#FFF4F0]"
              : fileError
                ? "border-solid border-error bg-[#FEF2F2]"
                : "border-dashed border-line bg-white"
          )}
        >
          <span
            className={cx(
              "flex h-12 w-12 items-center justify-center rounded-full bg-linen text-brand-red transition-transform duration-150",
              dragActive && "-translate-y-0.5"
            )}
          >
            <Icon name="upload" size={24} />
          </span>

          <p className="font-semibold text-ink">
            {dragActive
              ? "Drop to attach"
              : "Drag and drop your design here"}
          </p>

          <span className="text-sm text-muted">or</span>

          <input
            ref={fileInputRef}
            type="file"
            id="fileInput"
            accept={ACCEPTED}
            aria-describedby="dropzoneFormats"
            disabled={busy}
            onChange={onFileChange}
            className="sr-only"
          />

          <label
            htmlFor="fileInput"
            className={cx(
              secondaryButton,
              busy && "pointer-events-none opacity-60"
            )}
          >
            Browse files
          </label>

          <p id="dropzoneFormats" className="text-sm text-muted">
            PNG, JPG or PDF · up to 10 MB
          </p>
        </div>

        {fileError && (
          <div
            ref={fileAlertRef}
            tabIndex={-1}
            role="alert"
            className={alertErrorClass}
          >
            <Icon name="alert-circle" size={18} />
            <span>{fileError}</span>
          </div>
        )}
      </div>

      <div
        id="panel-figma"
        role="tabpanel"
        aria-labelledby="tab-figma"
        tabIndex={0}
        hidden={mode !== "figma"}
        className="mt-6 focus:outline-none"
      >
        <label
          htmlFor="figmaInput"
          className="block text-sm font-semibold text-ink"
        >
          Figma link
        </label>

        <input
          ref={figmaInputRef}
          type="url"
          id="figmaInput"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://www.figma.com/design/..."
          aria-invalid={Boolean(linkError)}
          aria-describedby={linkError ? "figmaHelp linkAlert" : "figmaHelp"}
          disabled={busy}
          className={cx(
            "mt-2 w-full rounded-lg border bg-white px-3 py-3 text-base placeholder:text-disabled focus:ring-2 focus:ring-focus sm:text-sm",
            linkError ? "border-error" : "border-line"
          )}
        />

        <p id="figmaHelp" className="mt-2 text-sm text-muted">
          Paste a link to a design file or a specific frame. We read the file
          key and, if present, the selected frame.
        </p>

        {linkError && (
          <div
            ref={linkAlertRef}
            id="linkAlert"
            tabIndex={-1}
            role="alert"
            className={alertErrorClass}
          >
            <Icon name="alert-circle" size={18} />
            <span>{linkError}</span>
          </div>
        )}

        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-semibold text-link">
            What links work?
          </summary>

          <ul className="mt-3 space-y-1.5 rounded-lg border border-line bg-linen p-4 text-xs leading-5 text-body">
            <li>
              <code className="font-mono">
                figma.com/design/:file_key/:file_name
              </code>{" "}
              — design file
            </li>
            <li>
              <code className="font-mono">
                figma.com/file/:file_key/:file_name
              </code>{" "}
              — design file (legacy)
            </li>
            <li>
              <code className="font-mono">
                figma.com/proto/:file_key/:file_name
              </code>{" "}
              — prototype
            </li>
            <li>
              <code className="font-mono">
                figma.com/board/:file_key/:file_name
              </code>{" "}
              — FigJam board
            </li>
            <li>
              <code className="font-mono">
                figma.com/slides/:file_key/:file_name
              </code>{" "}
              or <code className="font-mono">/deck/…</code> — slides
            </li>
            <li>
              <code className="font-mono">
                …/design/:fileKey/branch/:branchKey/:name
              </code>{" "}
              — branch
            </li>
            <li>
              <code className="font-mono">?node-id=4185-3778</code> — a
              specific frame, optional
            </li>
            <li>
              Dev Mode links with <code className="font-mono">?m=dev</code>{" "}
              also work.
            </li>
          </ul>
        </details>

        <button
          type="button"
          onClick={previewLink}
          disabled={busy}
          className={cx(primaryButton, "mt-5 w-full sm:w-auto")}
        >
          {busy && phase === "reading" && (
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              aria-hidden="true"
            />
          )}
          {busy && phase === "reading" ? "Uploading…" : "Preview design"}
        </button>

        {selectedLink && previewState !== "idle" && (
          <div className="mt-5 overflow-hidden rounded-card border border-line">
            <div className="flex items-center gap-2 border-b border-line px-4 py-3 text-sm font-medium text-body">
              <Icon name="frame" size={18} />
              Design preview
            </div>

            <div className="relative aspect-[16/10] w-full bg-linen">
              {previewState === "loading" && (
                <div className="absolute inset-0 grid place-items-center text-sm text-muted">
                  Loading preview…
                </div>
              )}

              <iframe
                key={previewKey}
                src={selectedLink.embedUrl}
                title="Figma design preview"
                allow="fullscreen"
                onLoad={() => setPreviewState("ready")}
                className={cx(
                  "h-full w-full border-0 bg-white transition-opacity duration-150",
                  previewState === "loading" && "opacity-0"
                )}
              />
            </div>

            {previewState === "unavailable" && (
              <div className={cx(alertWarningClass, "m-3")} role="status">
                <Icon name="alert-triangle" size={18} />
                <span>{COPY.previewWarning}</span>
                <button
                  type="button"
                  onClick={retryPreview}
                  className={cx(linkButton, "shrink-0")}
                >
                  Retry
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {phase === "reading" && (
        <div className="mt-6">
          <div className="flex items-center gap-2 text-sm font-medium text-body">
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-brand-red"
              aria-hidden="true"
            />
            Uploading your design…
          </div>

          <div
            className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-line"
            role="progressbar"
            aria-label="Uploading your design…"
            aria-valuetext="Uploading your design…"
          >
            <div className="progress-fill h-full w-1/2 rounded-full bg-brand-red" />
          </div>
        </div>
      )}

      {phase === "validating" && (
        <div className="mt-6 rounded-lg border border-line bg-linen p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Icon name="search" size={18} />
            Validating your submission…
          </p>

          <ul className="mt-3 space-y-2">
            {validationLabels.map((label, index) => {
              const done = validationStep > index;

              return (
                <li
                  key={label}
                  className={cx(
                    "flex items-center gap-2 text-sm",
                    done ? "text-success" : "text-muted"
                  )}
                >
                  <span
                    className={cx(
                      "flex h-5 w-5 items-center justify-center rounded-full border",
                      done
                        ? "border-success bg-success text-white"
                        : "border-line bg-white"
                    )}
                  >
                    {done && <Icon name="check" size={14} />}
                  </span>
                  {label}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {(phase === "ready" || phase === "success") && activeSource && (
        <div className="mt-6 flex items-center gap-3 rounded-lg border border-line bg-linen p-3">
          {mode === "upload" && selectedFile?.isImage ? (
            <img
              src={selectedFile.previewUrl}
              alt="Preview of the selected image"
              className="h-12 w-12 shrink-0 rounded-md border border-line object-cover"
            />
          ) : (
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-line bg-white text-brand-red">
              <Icon name={mode === "upload" ? "file" : "link"} size={20} />
            </span>
          )}

          <div className="min-w-0 flex-1">
            <p
              className={cx(
                "truncate text-sm font-semibold text-ink",
                mode === "figma" && "font-mono"
              )}
            >
              {sourceName}
            </p>
            <p className="truncate text-xs text-muted">{sourceMeta}</p>
          </div>

          <div className="flex shrink-0 gap-3">
            {mode === "upload" && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={linkButton}
              >
                Change
              </button>
            )}

            <button
              type="button"
              onClick={resetActiveSource}
              className={linkButton}
            >
              Remove
            </button>
          </div>
        </div>
      )}

      {networkError && (
        <div
          ref={networkAlertRef}
          tabIndex={-1}
          role="alert"
          className={alertErrorClass}
        >
          <Icon name="alert-circle" size={18} />
          <span>{COPY.network}</span>
          <button
            type="button"
            onClick={evaluate}
            className={cx(linkButton, "shrink-0")}
          >
            Retry
          </button>
        </div>
      )}

      {phase === "success" && (
        <div
          role="status"
          className="mt-6 flex gap-3 rounded-lg border border-[#A7D3CE] bg-[#EFF9F7] p-4 text-success"
        >
          <Icon name="check-circle" size={20} />

          <div>
            <p className="text-sm font-semibold">{COPY.success}</p>

            {mode === "figma" && selectedLink?.nodeIdColon && (
              <p className="mt-1 text-sm">
                We found a frame at node {selectedLink.nodeIdColon}.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="mt-6">
        <button
          type="button"
          id="evaluateBtn"
          onClick={evaluate}
          disabled={!activeSource || busy || phase === "idle"}
          className={cx(primaryButton, "w-full")}
        >
          {phase === "validating" && (
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              aria-hidden="true"
            />
          )}

          {phase === "success" ? "Submit another design" : "Evaluate design"}
        </button>
      </div>

      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
      </div>
    </div>
  );
}