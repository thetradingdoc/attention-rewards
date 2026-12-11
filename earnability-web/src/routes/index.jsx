import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import AppShell from "@/components/shell/AppShell";
import ControlsPanel from "@/components/discover/ControlsPanel";
import DemoControls from "@/components/discover/DemoControls";
import OfferDetailsSheet from "@/components/discover/OfferDetailsSheet";
import OfferFeed from "@/components/discover/OfferFeed";
import PlanSummary from "@/components/discover/PlanSummary";
import QueryCard from "@/components/discover/QueryCard";
import ScenarioNotice from "@/components/discover/ScenarioNotice";
import { findActivities, findOffer } from "@/lib/offers/adapter";
import { parseIntent } from "@/lib/offers/intent";
import {
  createRequestId,
  normalizeRequest,
  requestSignature,
} from "@/lib/oasis/contract";
import { recommendWithOasis } from "@/lib/server-fns";
import { setDiscoverFilters, startAttempt, useDemoState } from "@/lib/demo/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Earnability — Discover" },
      {
        name: "description",
        content:
          "Find short demo activities that fit your interests and the time you have. No real earnings.",
      },
    ],
  }),
  component: DiscoverPage,
});

function DiscoverPage() {
  const navigate = useNavigate();
  const { discover } = useDemoState();
  const recommend = useServerFn(recommendWithOasis);
  const [draftQuery, setDraftQuery] = useState(discover.query);
  const [activeOfferId, setActiveOfferId] = useState(null);
  const [ranking, setRanking] = useState(null);
  const [rankingPending, setRankingPending] = useState(false);
  const feedRef = useRef(null);
  const runRef = useRef(0);
  const signatureRef = useRef("");
  const pendingRef = useRef(false);

  // Keep the text field in step with the saved query (e.g. returning from Wallet).
  useEffect(() => {
    setDraftQuery(discover.query);
  }, [discover.query]);

  const results = useMemo(
    () =>
      findActivities({
        query: discover.query,
        minutes: discover.minutes,
        videosOnly: discover.videosOnly,
        noPurchase: discover.noPurchase,
        noSurveys: discover.noSurveys,
        scenario: discover.scenario,
        includeRelated: discover.includeRelated,
      }),
    [
      discover.query,
      discover.minutes,
      discover.videosOnly,
      discover.noPurchase,
      discover.noSurveys,
      discover.scenario,
      discover.includeRelated,
    ],
  );

  const normalizedRequest = useMemo(
    () =>
      normalizeRequest({
        query: discover.query,
        minutes: discover.minutes,
        videosOnly: discover.videosOnly,
        noPurchase: discover.noPurchase,
        noSurveys: discover.noSurveys,
        scenario: discover.scenario,
        includeRelated: discover.includeRelated,
      }),
    [
      discover.query,
      discover.minutes,
      discover.videosOnly,
      discover.noPurchase,
      discover.noSurveys,
      discover.scenario,
      discover.includeRelated,
    ],
  );

  // A filter change makes any earlier ranking stale, so the feed drops back to
  // the local order until the visitor asks Oasis again.
  useEffect(() => {
    signatureRef.current = requestSignature(normalizedRequest);
    setRanking((current) =>
      current && current.signature !== signatureRef.current ? null : current,
    );
  }, [normalizedRequest]);

  const activeOffer = activeOfferId ? findOffer(activeOfferId) : null;

  const handleFind = async () => {
    if (pendingRef.current) return;

    // Parse the sentence before anything else: an explicit minute count, videos
    // only, no surveys and no purchases become the effective preferences for
    // the local feed, the plan window and the Oasis request alike.
    const intent = parseIntent(draftQuery);
    const effective = {
      query: draftQuery,
      minutes: intent.minutes ?? discover.minutes,
      videosOnly: intent.videosOnly ?? discover.videosOnly,
      noPurchase: intent.noPurchase ?? discover.noPurchase,
      noSurveys: intent.noSurveys ?? discover.noSurveys ?? false,
    };

    setDiscoverFilters(effective);
    window.requestAnimationFrame(() => {
      feedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    const request = normalizeRequest(effective);
    const signature = requestSignature(request);
    signatureRef.current = signature;

    const runId = runRef.current + 1;
    runRef.current = runId;
    pendingRef.current = true;
    setRankingPending(true);
    setRanking(null);

    // One idempotency key per request: a safe retry reuses it so Oasis dedupes.
    const requestId = createRequestId();
    const payload = { requestId, ...request };

    try {
      let result = null;
      try {
        result = await recommend({ data: payload });
      } catch {
        result = await recommend({ data: payload }).catch(() => null);
      }

      // Ignore a late answer if the filters moved on while Oasis was thinking.
      if (runRef.current !== runId || signatureRef.current !== signature) return;

      setRanking({
        ...(result ?? {
          source: "local",
          reason: "unavailable",
          offerIds: [],
          reasonsById: {},
        }),
        requestId,
        signature,
      });
    } finally {
      if (runRef.current === runId) {
        pendingRef.current = false;
        setRankingPending(false);
      }
    }
  };

  const handleStartDemo = () => {
    if (!activeOffer) return;
    startAttempt(activeOffer.id);
    setActiveOfferId(null);
    navigate({ to: "/activity" });
  };

  return (
    <AppShell>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_auto] lg:gap-8">
        <div className="space-y-4 lg:col-start-1 lg:row-start-1">
          <QueryCard
            value={draftQuery}
            onChange={setDraftQuery}
            onFind={handleFind}
            pending={rankingPending}
          />
          <ControlsPanel
            minutes={discover.minutes}
            onMinutesChange={(minutes) => setDiscoverFilters({ minutes })}
            videosOnly={discover.videosOnly}
            onVideosOnlyChange={(videosOnly) =>
              setDiscoverFilters({ videosOnly })
            }
            noPurchase={discover.noPurchase}
            onNoPurchaseChange={(noPurchase) =>
              setDiscoverFilters({ noPurchase })
            }
            noSurveys={discover.noSurveys}
            onNoSurveysChange={(noSurveys) =>
              setDiscoverFilters({ noSurveys })
            }
          />
          <DemoControls
            scenario={discover.scenario}
            onScenarioChange={(scenario) =>
              setDiscoverFilters({ scenario, includeRelated: false })
            }
          />
          <ScenarioNotice
            notice={results.scenario.notice}
            resolved={discover.includeRelated}
            onSeeRelated={() => setDiscoverFilters({ includeRelated: true })}
          />
        </div>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <PlanSummary
            totals={results.totals}
            minutes={discover.minutes}
            planned={results.planned}
            untimedCount={results.untimed.length}
          />
        </div>

        <div ref={feedRef} className="lg:col-start-1 lg:row-start-2">
          <OfferFeed
            results={results}
            minutes={discover.minutes}
            ranking={ranking}
            onOpenOffer={setActiveOfferId}
          />
        </div>
      </div>

      <OfferDetailsSheet
        offer={activeOffer}
        open={Boolean(activeOffer)}
        onClose={() => setActiveOfferId(null)}
        onStart={handleStartDemo}
      />
    </AppShell>
  );
}