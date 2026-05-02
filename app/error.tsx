"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="container">
      <div className="stateCard">
        <h2>Κάτι πήγε στραβά</h2>
        <p>{error.message}</p>
        <button className="retryBtn" onClick={() => reset()}>
          Δοκίμασε ξανά
        </button>
      </div>
    </main>
  );
}
