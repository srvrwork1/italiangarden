"use strict";

const { issueSignedToken } = require("@vercel/blob");
const { handleUpload, handleUploadPresigned } = require("@vercel/blob/client");
const auth = require("../lib/auth");
const { readBody } = require("../lib/http");

const AUDIO_MAX = 10 * 1024 * 1024;
const IMAGE_MAX = 8 * 1024 * 1024;

function uploadMode() {
  if (process.env.BLOB_WEBHOOK_PUBLIC_KEY) return "presigned";
  if (process.env.BLOB_READ_WRITE_TOKEN) return "token";
  return "none";
}

function policyFor(clientPayload) {
  let kind = "image";
  try {
    const parsed = JSON.parse(clientPayload || "{}");
    if (parsed && parsed.kind === "music") kind = "music";
  } catch (error) {
    kind = "image";
  }

  if (kind === "music") {
    return {
      allowedContentTypes: ["audio/*"],
      maximumSizeInBytes: AUDIO_MAX,
      addRandomSuffix: true
    };
  }

  return {
    allowedContentTypes: ["image/*"],
    maximumSizeInBytes: IMAGE_MAX,
    addRandomSuffix: true
  };
}

module.exports = async (req, res) => {
  if (req.method === "GET") {
    const actor = await auth.requireUser(req, res, "developer");
    if (!actor) return;
    return res.status(200).json({ ok: true, mode: uploadMode() });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Metode tidak diizinkan." });
  }

  let body;
  try {
    body = await readBody(req);
  } catch (error) {
    return res.status(400).json({ ok: false, error: error.message });
  }

  const type = body && body.type;
  if (type !== "blob.generate-presigned-url" && type !== "blob.generate-client-token") {
    return res.status(400).json({ ok: false, error: "Permintaan unggah tidak valid." });
  }

  const actor = await auth.requireUser(req, res, "developer");
  if (!actor) return;

  try {
    if (type === "blob.generate-presigned-url") {
      if (uploadMode() !== "presigned") {
        return res.status(400).json({ ok: false, error: "Unggah presigned belum aktif di project ini." });
      }

      const jsonResponse = await handleUploadPresigned({
        body,
        request: req,
        getSignedToken: async function (pathname, clientPayload) {
          const policy = policyFor(clientPayload);
          return {
            token: await issueSignedToken({ pathname: pathname, operations: ["put"] }),
            urlOptions: policy
          };
        }
      });
      return res.status(200).json(jsonResponse);
    }

    if (uploadMode() !== "token") {
      return res.status(400).json({ ok: false, error: "BLOB_READ_WRITE_TOKEN belum aktif di project ini." });
    }

    const jsonResponse = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async function (pathname, clientPayload) {
        return policyFor(clientPayload);
      }
    });
    return res.status(200).json(jsonResponse);
  } catch (error) {
    return res.status(400).json({
      ok: false,
      error: error.message || "Gagal menyiapkan unggahan file."
    });
  }
};
