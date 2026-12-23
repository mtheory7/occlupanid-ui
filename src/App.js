import { HORG_LINKS } from "./HorgLinks";
import { useEffect, useState } from "react";
import "./App.css";

const API_BASE_URL = "https://5carjrqszgmyvf7pgtsxgy2wqm0jmkzm.lambda-url.us-east-1.on.aws"; //PRODUCTION URL
//const API_BASE_URL = "https://y4trewwiad5ch24nqbm5m2rmpy0odygp.lambda-url.us-east-1.on.aws"; //TEST URL
//const API_BASE_URL = "http://localhost:8080";
const GITHUB_URL = "https://github.com/mtheory7/OcclupanID";
const TARGET_SIZE = 227;

function formatSpeciesName(raw) {
  return raw
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(" ")
    .map((word, idx) => (idx === 0 ? word : word.toLowerCase()))
    .join(" ");
}

const SUPPORTED_SPECIES = Object.keys(HORG_LINKS).sort((a, b) =>
  formatSpeciesName(a).localeCompare(formatSpeciesName(b))
);

function SpeciesLink({ speciesName }) {
  const displayName = formatSpeciesName(speciesName);
  const url = HORG_LINKS[speciesName];

  if (!url) {
    return <em>{displayName}</em>;
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="species-link"
      title={`View ${displayName} on HORG`}
    >
      <em>{displayName}</em>
      <span className="external-icon" aria-hidden="true">
        ↗
      </span>
    </a>
  );
}

function cropAndResizeTo227(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      const srcWidth = img.naturalWidth;
      const srcHeight = img.naturalHeight;
      const cropSize = Math.min(srcWidth, srcHeight);
      const offsetX = (srcWidth - cropSize) / 2;
      const offsetY = (srcHeight - cropSize) / 2;

      const canvas = document.createElement("canvas");
      canvas.width = TARGET_SIZE;
      canvas.height = TARGET_SIZE;

      const ctx = canvas.getContext("2d");
      //ctx.imageSmoothingEnabled = true;
      //ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        img,
        offsetX,
        offsetY,
        cropSize,
        cropSize,
        0,
        0,
        TARGET_SIZE,
        TARGET_SIZE
      );

      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Failed to process image."));
          }
        },
        "image/jpeg",
        0.95
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not load selected image."));
    };

    img.src = objectUrl;
  });
}

export default function App() {
  const [processedBlob, setProcessedBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showSupported, setShowSupported] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setResult(null);
    setError(null);

    try {
      const croppedBlob = await cropAndResizeTo227(file);
      setProcessedBlob(croppedBlob);
      setPreviewUrl(URL.createObjectURL(croppedBlob));
    } catch (err) {
      setError(err.message || "Failed to process image.");
    }
  };

  const handleClassify = async () => {
    if (!processedBlob) return;
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("image", processedBlob, "occlupanid_227.jpg");

      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.message || `Server error (${response.status})`);
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err.message || "Failed to classify image.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container">
      <h1>OcclupanID Classifier</h1>
      <p className="subtitle">Take a photo or upload a bread clip against a plain background.</p>

      <div className="button-row">
        <label className="btn secondary">
          Take Photo
          <input
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={handleFileSelected}
          />
        </label>

        <label className="btn secondary">
          Upload Image
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={handleFileSelected}
          />
        </label>
      </div>

      {previewUrl && (
        <div className="preview-card">
          <img
            src={previewUrl}
            alt="Selected occlupanid"
            width={227}
            height={227}
            className="preview-img"
          />
          <button className="btn primary" onClick={handleClassify} disabled={loading}>
            {loading ? "Identifying..." : "Identify Species"}
          </button>
        </div>
      )}

      {error && <div className="error-box">{error}</div>}

      {result && (
        <section className="result-card">
          <div className="top-match">
            <span className="badge">Best Match</span>
            <h2>
              <SpeciesLink speciesName={result.topClass} />
            </h2>
            <p className="confidence">
              {(result.confidence * 100).toFixed(2)}% confidence ({result.inferenceTimeMs} ms)
            </p>
          </div>

          <h3>Top Candidates</h3>
          <ul className="candidate-list">
            {result.topCandidates.map((c) => (
              <li key={c.className}>
                <div className="candidate-header">
                  <span>
                    <SpeciesLink speciesName={c.className} />
                  </span>
                  <span>{(c.probability * 100).toFixed(1)}%</span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${Math.max(2, c.probability * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <footer className="repo-footer">
        <button
          type="button"
          className="footer-toggle-link"
          aria-expanded={showSupported}
          aria-controls="supported-species-list"
          onClick={() => setShowSupported((prev) => !prev)}
        >
          {showSupported
            ? "Hide supported species"
            : `View supported species (${SUPPORTED_SPECIES.length})`}
        </button>

        {showSupported && (
          <div id="supported-species-list" className="supported-card">
            <ul className="supported-list">
              {SUPPORTED_SPECIES.map((species) => (
                <li key={species}>
                  <SpeciesLink speciesName={species} />
                </li>
              ))}
            </ul>
          </div>
        )}

        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="repo-link"
        >
          View source on GitHub
          <span className="external-icon" aria-hidden="true">↗</span>
        </a>
      </footer>
    </main>
  );
}