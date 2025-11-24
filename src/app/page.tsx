"use client";
// import { useState } from "react";
import React from "react";

const CHUNK_SIZE = 10 * 1024 * 1024; // 10 MB

// Split File → array of Blobs
async function splitFile(file: File) {
  const chunks: Blob[] = [];
  for (let start = 0; start < file.size; start += CHUNK_SIZE) {
    chunks.push(file.slice(start, Math.min(start + CHUNK_SIZE, file.size)));
  }
  return chunks;
}

// Merge array of Blobs → File
// Extract number from "filename.part3"
function getPartIndex(filename: string): number | null {
  const match = filename.match(/\.part(\d+)_(\d+)$/);
  return match ? parseInt(match[1], 10) : null;
}
function getPartIndexMax(filename: string): number | null {
  const match = filename.match(/\.part(\d+)_(\d+)$/);
  return match ? parseInt(match[2], 10) : null;
}

async function safeMerge(files: FileList) {
  const list = Array.from(files);

  // Pull out indexes
  const parts = list.map((file) => ({
    file,
    index: getPartIndex(file.name),
  }));

  // ❌ error if naming wrong
  if (parts.some((p) => p.index === null)) {
    alert("Error: Some files are not named with .partX");
    return;
  }

  // Sort them by index
  parts.sort((a, b) => a.index! - b.index!);

  // Check for missing middle parts and missing last part
  // Example: if we have parts 0,1,2,4 → missing 3 AND missing last (4 should be last but real last is 4? or we don't know? we enforce sequential)
  const highestIndex = getPartIndexMax(parts[0].file.name);
  if (!highestIndex) {
    alert("Error: Some files are not named with .partX");
    return;
  }

  // If highestIndex + 1 != number of files => missing last
  if (highestIndex !== parts.length) {
    // const missingLast = highestIndex; // the highest expected
    alert(`Error: Missing last part: .part${parts.length - 1}`);
    return;
  }

  // Now check each part exists in order
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].index !== i) {
      alert(`Error: Missing part .part${i}`);
      return;
    }
  }

  // Everything valid → merge
  const blobs = parts.map((p) => p.file);
  const mergedBlob = new Blob(blobs);
  const match = list[0].name.match(/^(.*)\.part(\d+)_(\d+)$/);
  if (!match) return null;

  const original = match[1];   // "myvideo.mp4"
  const mergedFile = new File([mergedBlob], original);

  alert("Merge complete. Downloading file…");
  alert(original)

  // Auto download
  const url = URL.createObjectURL(mergedFile);
  const a = document.createElement("a");
  a.href = url;
  a.download = original
  a.click();
  URL.revokeObjectURL(url);
}

export default function Page() {
  // const [originalName, setOriginalName] = useState("");

  // -----------------------------
  // MODE 1: SPLIT + AUTO-DOWNLOAD
  // -----------------------------
  const handleSplitUpload = async (file: File) => {
    // setOriginalName(file.name);

    console.log("Splitting...");
    const chunks = await splitFile(file); // wait for split

    console.log("Split", chunks.length, "chunks");
    alert("Split finished. Downloading chunks…");

    // auto-download all chunks
    chunks.forEach((chunk, i) => {
      const url = URL.createObjectURL(chunk);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${file.name}.part${i}_${chunks.length}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  };

  // -----------------------------
  // MODE 2: MERGE + AUTO-DOWNLOAD
  // -----------------------------
  // const handleMergeUpload = async (files: FileList) => {
  //   if (!originalName) {
  //     alert("Please split something first or enter the original filename.");
  //     return;
  //   }

  //   console.log("Merging...");
  //   const mergedFile = await safeMerge(files, originalName);

  //   console.log("Merged!");
  //   alert("Merge finished. Downloading file…");

  //   // auto-download merged file
  //   const url = URL.createObjectURL(mergedFile);
  //   const a = document.createElement("a");
  //   a.href = url;
  //   a.download = originalName; // restored name
  //   document.body.appendChild(a);
  //   a.click();
  //   document.body.removeChild(a);
  //   URL.revokeObjectURL(url);
  // };

  return (
    <div style={{ padding: 24, maxWidth: 600 }}>
      <h1>Split & Merge (Client-Only, No FS)</h1>

      <h2>1) Upload file → wait → auto split → download chunks</h2>
      <input
        type="file"
        onChange={(e) =>
          e.target.files?.[0] && handleSplitUpload(e.target.files[0])
        }
      />

      <h2 style={{ marginTop: 40 }}>
        2) Upload chunks → wait → auto merge → download final
      </h2>
      <p>Make sure chunks are named: filename.part0, filename.part1, …</p>
      <input
        type="file"
        multiple
        onChange={(e) => {
          if (!e.target.files?.length) return;
          // if (!originalName) {
          //   alert("Please split a file first or enter original filename.");
          //   return;
          // }
          safeMerge(e.target.files);
        }}
      />
    </div>
  );
}
