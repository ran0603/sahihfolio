import { Provider } from "@sahihfolio/database";
import { Archive, CircleCheck, Undo } from "lucide-react";

export default function ProviderEditSide({
  provider,
  handleUnpublish,
  handlePublish,
  handleArchive,
  handleUnarchive,
  confirmAction,
  setConfirmAction,
  isBusy,
}: {
  provider: Provider;
  handleUnpublish: () => void;
  handlePublish: () => void;
  handleArchive: () => void;
  handleUnarchive: () => void;
  confirmAction?: "publish" | "draft" | "archive" | null;
  setConfirmAction?: (action: "publish" | "draft" | "archive" | null) => void;
  isBusy?: boolean;
}) {
  return (
    <div className="sidecol">
      <section className="rdy side" aria-labelledby="m7-st">
        <h2 id="m7-st">Status</h2>
        <div className="hb" style={{ margin: "0 0 10px" }}>
          <span className="badge b-pos">Published</span>
        </div>
        <p className="hint" style={{ margin: "0 0 8px" }}>
          Needed to stay published:
        </p>
        <ul className="rl">
          <li className="ok">
            <CircleCheck className="ic" width={18} height={18} />
            <span>
              Reviewed in the last 90 days
              <span className="vh">, done</span>
            </span>
          </li>
          <li className="ok">
            <CircleCheck className="ic" width={18} height={18} />
            <span>
              A disclosure link<span className="vh">, done</span>
            </span>
          </li>
          <li className="ok">
            <CircleCheck className="ic" width={18} height={18} />
            <span>
              At least one supported country
              <span className="vh">, done</span>
            </span>
          </li>
          <li className="ok">
            <CircleCheck className="ic" width={18} height={18} />
            <span>
              A source for the screening claim
              <span className="vh">, done</span>
            </span>
          </li>
        </ul>
        <div className="side-a">
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              data-act="ask-draft"
            >
              <Undo className="ic" width={16} height={16} /> Move to draft
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              data-act="ask-arc"
            >
              <Archive className="ic" width={16} height={16} /> Archive
            </button>
          </div>
        </div>
      </section>
      <section className="rdy side" aria-labelledby="m7-dt">
        <h2 id="m7-dt">Details</h2>
        <dl className="dl">
          <dt>ID</dt>
          <dd>
            <code>p-amanah-trade</code>
          </dd>
          <dt>Slug</dt>
          <dd>
            <code>amanah-trade</code>
          </dd>
          <dt>Created</dt>
          <dd>14 Jan 2026</dd>
          <dt>Updated</dt>
          <dd>28 Oct 2026</dd>
        </dl>
      </section>
      <section className="rdy side" aria-labelledby="m7-pv">
        <h2 id="m7-pv">Preview by country</h2>
        <ul className="pl">
          <li>
            <span>Malaysia</span>
            <span className="tr-l">
              <span className="badge b-pos">Published</span>
              <button
                type="button"
                className="link-btn"
                data-act="preview"
                data-c="MY"
              >
                Preview<span className="vh"> for Malaysia</span>
              </button>
            </span>
          </li>
          <li>
            <span>Singapore</span>
            <span className="tr-l">
              <span className="badge b-neutral">Draft</span>
              <button
                type="button"
                className="link-btn"
                data-act="preview"
                data-c="SG"
              >
                Preview<span className="vh"> for Singapore</span>
              </button>
            </span>
          </li>
          <li>
            <span>United Arab Emirates</span>
            <span className="tr-l">
              <span className="badge b-pos">Published</span>
              <button
                type="button"
                className="link-btn"
                data-act="preview"
                data-c="AE"
              >
                Preview
                <span className="vh"> for United Arab Emirates</span>
              </button>
            </span>
          </li>
        </ul>
        <p className="hint" style={{ margin: "8px 0 0" }}>
          Shows it as a visitor from that country would see it. A country that’s
          still a draft isn’t in the Finder yet.
        </p>
      </section>
      <section className="rdy side" aria-labelledby="m7-hs">
        <h2 id="m7-hs">History</h2>
        <ol className="hl">
          <li>
            <b>Razan K.</b> marked the provider as reviewed
            <span className="muted">28 Oct 2026, 10:12</span>
          </li>
          <li>
            <b>Layla M.</b> edited fees
            <span className="muted">2 Oct 2026, 15:30</span>
          </li>
          <li>
            <b>Razan K.</b> published the provider
            <span className="muted">14 Jan 2026, 09:05</span>
          </li>
        </ol>
      </section>
    </div>
  );
}
