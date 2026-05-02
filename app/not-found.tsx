import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container">
      <div className="stateCard">
        <h2>Το άρθρο δεν βρέθηκε</h2>
        <p>Το άρθρο που ζητήσατε δεν υπάρχει.</p>
        <Link className="retryBtn" href="/">
          Επιστροφή Αρχική
        </Link>
      </div>
    </main>
  );
}
