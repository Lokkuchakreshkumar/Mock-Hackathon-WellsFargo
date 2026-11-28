import { Icon } from "../components/Icon";
import { cx } from "../components/Icon";
import { PlaceholderLink } from "../components/PlaceholderLink";
import { SubmissionPanel } from "../components/SubmissionPanel";

const container = "mx-auto w-full max-w-[1200px] px-5 sm:px-6";
const primaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-red px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-red-dark active:translate-y-px disabled:cursor-not-allowed disabled:bg-[#EDE9E8] disabled:text-disabled";
const textLink =
  "text-sm font-semibold text-link underline decoration-2 underline-offset-4 transition-[text-decoration-thickness] hover:decoration-4";

const steps = [
  {
    number: "01",
    icon: "layout",
    title: "Create or pick a design",
    body: "Work in Figma, or have a PNG, JPG or PDF ready.",
  },
  {
    number: "02",
    icon: "upload",
    title: "Submit it",
    body: "Paste a Figma link or upload a file. We check the format and read the right parts.",
  },
  {
    number: "03",
    icon: "check-circle",
    title: "Get evaluated",
    body: "See deterministic rule results and an AI-assisted design review.",
  },
];

const paths = [
  {
    icon: "shield",
    title: "Deterministic checks",
    body: "Fast, repeatable rules. We verify the file opens, the frame is present, required screens exist, naming and structure are consistent, and basic contrast and sizing rules pass. Same input, same result every time.",
  },
  {
    icon: "sparkles",
    title: "AI-assisted review",
    body: "A qualitative read of layout hierarchy, clarity, consistency and accessibility. It produces comments and suggestions — it does not replace a human decision.",
  },
];

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-panel"
      >
        Skip to content
      </a>

      <header className="w-full border-b border-line bg-white">
        <div className={cx(container, "flex h-14 items-center justify-between gap-4 sm:h-16")}>
          <a href="#main" className="relative inline-flex flex-col items-start text-[15px] font-bold text-ink max-sm:text-sm">
            UX Assignment Evaluation
            <span className="absolute -bottom-1.5 left-0 h-[3px] w-8 rounded-full bg-gold" aria-hidden="true" />
          </a>
          <nav aria-label="Primary" className="flex items-center gap-4 sm:gap-6">
            <a href="#how-it-works" className={cx(textLink, "hidden sm:inline")}>How it works</a>
            <a href="#submit" className={cx(primaryButton, "min-h-11 px-4 py-2")}>
              <span className="hidden sm:inline">Submit your design</span>
              <span className="sm:hidden">Submit</span>
            </a>
          </nav>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="py-14 sm:py-16 lg:py-24" aria-labelledby="heroHeading">
          <div className={cx(container, "grid items-center gap-12 min-[800px]:grid-cols-[60fr_40fr] lg:grid-cols-[55fr_45fr] lg:gap-16")}>
            <div>
              <p className="inline-flex items-center rounded-full border border-line bg-linen px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-body">
                UX ASSIGNMENT EVALUATION · DESIGN SUBMISSION
              </p>
              <h1 id="heroHeading" className="mt-6 text-[30px] font-bold leading-[38px] sm:text-4xl sm:leading-[44px] lg:text-[48px] lg:leading-[56px]">
                Design it. Submit it. See how it holds up.
              </h1>
              <p className="mt-5 max-w-[560px] text-base leading-6 text-body">
                A practice challenge: submit a Figma design or an exported image, and get a structured read on how it holds up.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 max-sm:flex-col max-sm:items-stretch">
                <a href="#submit" className={cx(primaryButton, "w-full sm:w-auto")}>
                  Submit your design <Icon name="arrow-right" size={18} />
                </a>
                <a href="#evaluation" className={textLink}>See how evaluation works</a>
              </div>
              <p className="mt-8 flex items-center gap-2 text-sm text-muted">
                <Icon name="check-circle" size={18} className="text-success" />
                PNG, JPG or PDF · or paste a Figma link
              </p>
            </div>

            <div aria-hidden="true">
              <div className="rounded-card border border-line bg-white p-4 shadow-panel sm:p-5">
                <div className="flex items-center gap-3 pb-4">
                  <span className="flex gap-1.5" aria-hidden="true">
                    <i className="h-2 w-2 rounded-full bg-line" />
                    <i className="h-2 w-2 rounded-full bg-line" />
                    <i className="h-2 w-2 rounded-full bg-line" />
                  </span>
                  <span className="text-xs text-muted">Checkout flow / frame 04</span>
                </div>
                <div className="rounded-lg border border-line bg-linen p-3 sm:p-5">
                  <div className="mx-auto flex w-full max-w-[300px] flex-col gap-3 rounded-md border border-line bg-white p-4 shadow-card sm:p-5">
                    <div className="mini-bar" />
                    <div className="mini-title" />
                    <div className="mini-line w80" />
                    <div className="mini-line w60" />
                    <div className="mini-blocks"><span /><span /><span /></div>
                    <div className="mini-button" />
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-linen px-3 py-1.5 text-xs font-medium text-body">
                    <Icon name="shield" size={16} /> Rules check
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F0D98A] bg-gold-tint px-3 py-1.5 text-xs font-medium text-ink">
                    <Icon name="sparkles" size={16} /> AI review
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="py-16 md:py-16 lg:py-24" aria-labelledby="howHeading">
          <div className={container}>
            <h2 id="howHeading" className="text-[22px] leading-[30px] md:text-[26px] md:leading-[34px] lg:text-[32px] lg:leading-[40px]">
              Three steps, from file to feedback
            </h2>
            <ol className="mt-8 grid gap-4 min-[800px]:grid-cols-3">
              {steps.map((step) => (
                <li key={step.number} className="rounded-card border border-line bg-white p-6 shadow-card">
                  <div className="flex items-center justify-between">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-linen text-xs font-bold text-ink">{step.number}</span>
                    <Icon name={step.icon} size={20} className="text-brand-red" />
                  </div>
                  <h3 className="mt-5 text-lg leading-7">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-body">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Two evaluation paths */}
        <section id="evaluation" className="bg-sand py-16 lg:py-24" aria-labelledby="evalHeading">
          <div className={container}>
            <h2 id="evalHeading" className="text-[22px] leading-[30px] md:text-[26px] md:leading-[34px] lg:text-[32px] lg:leading-[40px]">
              Two ways your design gets evaluated
            </h2>
            <div className="mt-8 grid gap-4 min-[720px]:grid-cols-2">
              {paths.map((path) => (
                <article key={path.title} className="rounded-card border border-line bg-white p-6 shadow-card">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-linen text-brand-red">
                    <Icon name={path.icon} size={20} />
                  </span>
                  <h3 className="mt-5 text-lg leading-7">{path.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-body">{path.body}</p>
                </article>
              ))}
            </div>
            <p className="mt-6 max-w-[860px] text-sm leading-6 text-muted">
              Both paths run on the submission you make here. This mock site shows the submission experience; the evaluation engine is out of scope for this build.
            </p>
          </div>
        </section>

        {/* Submission */}
        <section id="submit" className="py-16 lg:py-24" aria-label="Submit your design">
          <div className={container}>
            <SubmissionPanel />
          </div>
        </section>

        {/* What happens next */}
        <section className="border-y border-line bg-linen py-8" aria-labelledby="nextHeading">
          <div className={container}>
            <h2 id="nextHeading" className="sr-only">What happens next</h2>
            <ul className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-10">
              {[
                { icon: "shield", label: "Format checked" },
                { icon: "check-circle", label: "No account needed" },
                { icon: "repeat", label: "You can resubmit" },
              ].map((item) => (
                <li key={item.label} className="flex items-center gap-2 text-sm font-medium text-body">
                  <Icon name={item.icon} size={18} className="text-success" /> {item.label}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="py-8">
        <div className={cx(container, "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between")}>
          <p className="text-sm text-muted">UX Assignment Evaluation · A practice exercise, not affiliated with Wells Fargo.</p>
          <nav aria-label="Footer" className="flex gap-5">
            <PlaceholderLink>Rules</PlaceholderLink>
            <PlaceholderLink>Privacy</PlaceholderLink>
          </nav>
        </div>
      </footer>
    </>
  );
}
