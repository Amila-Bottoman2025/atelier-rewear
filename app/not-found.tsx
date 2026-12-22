import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container">
      <div className="empty-state" style={{ paddingBlock: 96 }}>
        <p className="eyebrow">404 · Not on the rail</p>
        <h1 className="page-title" style={{ fontSize: "clamp(2.5rem, 6vw, 4.5rem)" }}>
          This piece is not here
        </h1>
        <p className="lead">
          It may have been sold, or the link is wrong. Every piece in the archive is one of one, so sold pieces leave the rail for good.
        </p>
        <div className="row-wrap">
          <Link href="/collections" className="btn btn-primary">
            Browse the archive
          </Link>
          <Link href="/" className="btn btn-secondary">
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
