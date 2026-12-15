"use client";

import Icon from "@/components/Icon";
import type { GeoStatus } from "@/lib/maps/useGeolocation";

type Props = {
  status: GeoStatus;
  message?: string;
  onRequest: () => void;
  localityQuery: string;
  onLocalityQuery: (v: string) => void;
};

const CAN_RETRY: GeoStatus[] = ["denied", "unavailable", "timeout"];

export default function LocationPermission({ status, message, onRequest, localityQuery, onLocalityQuery }: Props) {
  const showFallback = status === "denied" || status === "unavailable" || status === "timeout" || status === "unsupported";

  return (
    <div className="pd-permission">
      {status === "granted" ? (
        <p className="pd-permission__ok">
          <Icon name="check-circle" className="icon--sm" /> Showing properties near your current location.
        </p>
      ) : (
        <button type="button" className="btn btn--accent pd-permission__btn" onClick={onRequest} disabled={status === "requesting"}>
          <Icon name="compass" className="icon--sm" />
          {status === "requesting" ? "Finding your location…" : "Explore Properties Near Me"}
        </button>
      )}

      {showFallback ? (
        <div className="pd-permission__fallback">
          {message ? (
            <p className="pd-permission__msg">
              <Icon name="info" className="icon--sm" /> {message}
            </p>
          ) : null}
          <label className="pd-permission__search">
            <span>Or search by locality</span>
            <input
              type="text"
              value={localityQuery}
              onChange={(e) => onLocalityQuery(e.target.value)}
              placeholder="e.g. Whitefield, HSR Layout"
            />
          </label>
          {CAN_RETRY.includes(status) ? (
            <button type="button" className="a-btn sm" onClick={onRequest}>
              Try location again
            </button>
          ) : null}
        </div>
      ) : null}

      <p className="pd-permission__disclaimer">Distances shown are approximate, straight-line distances — not driving time.</p>
    </div>
  );
}
