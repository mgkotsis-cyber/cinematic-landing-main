"use client";

export default function PostError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="container">
      <div className="stateCard">
        <h2>Αποτυχία φόρτωσης άρθρου</h2>
        <p>{error.message}</p>
        <button className="retryBtn" onClick={() => reset()}>
          Δοκίμασε ξανά
        </button>
      </div>
    </main>
  );
}
