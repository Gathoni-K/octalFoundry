import { describe, it, expect, vi } from "vitest";
import { createTimetableHandler, confirmTimetableEntryHandler } from "../../../controllers/timetableController.js";
import { createTimetable } from "../../../features/ai/ocrGenerator/createTimetable.js";
import { confirmTimetableEntry } from "../../../features/ai/ocrGenerator/confirmTimetableEntry.js";
import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../../middlewares/authMiddleware.js";

vi.mock("../../../ai/ocrGenerator/createTimetable", () => ({ createTimetable: vi.fn() }));
vi.mock("../../../ai/ocrGenerator/confirmTimetableEntry", () => ({ confirmTimetableEntry: vi.fn() }));

function mockRes() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    send: vi.fn().mockReturnThis(),
  } as unknown as Response;
}

describe("createTimetableHandler", () => {
  it("rejects a non-URL sourceImageUrl", async () => {
    const req = { body: { sourceImageUrl: "not-a-url" }, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    await createTimetableHandler(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    expect(createTimetable).not.toHaveBeenCalled();
  });

  it("returns 201 with the result on success", async () => {
    vi.mocked(createTimetable).mockResolvedValueOnce({
      timetableId: "tt-1",
      entries: [{ id: "e1", confidence: "high", confirmed: true }],
    });

    const req = { body: { sourceImageUrl: "https://example.com/img.jpg" }, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    await createTimetableHandler(req, res, next);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ timetableId: "tt-1" }));
  });

  it("forwards service errors to next", async () => {
    const serviceError = new Error("boom");
    vi.mocked(createTimetable).mockRejectedValueOnce(serviceError);

    const req = { body: { sourceImageUrl: "https://example.com/img.jpg" }, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    await createTimetableHandler(req, res, next);

    expect(next).toHaveBeenCalledWith(serviceError);
  });
});

describe("confirmTimetableEntryHandler", () => {
  it("rejects an invalid entryId param", async () => {
    const req = { params: { entryId: "not-a-uuid" }, body: {}, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    await confirmTimetableEntryHandler(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    expect(confirmTimetableEntry).not.toHaveBeenCalled();
  });

  it("rejects a body with an unexpected field", async () => {
    const req = {
      params: { entryId: "123e4567-e89b-12d3-a456-426614174000" },
      body: { notAField: "x" },
      user: { id: "user-1" },
    } as unknown as AuthenticatedRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    await confirmTimetableEntryHandler(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
  });

  it("returns 204 on success with an empty body", async () => {
    vi.mocked(confirmTimetableEntry).mockResolvedValueOnce(undefined);

    const req = {
      params: { entryId: "123e4567-e89b-12d3-a456-426614174000" },
      body: {},
      user: { id: "user-1" },
    } as unknown as AuthenticatedRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    await confirmTimetableEntryHandler(req, res, next);

    expect(res.status).toHaveBeenCalledWith(204);
  });

  it("forwards service errors to next", async () => {
    const serviceError = new Error("boom");
    vi.mocked(confirmTimetableEntry).mockRejectedValueOnce(serviceError);

    const req = {
      params: { entryId: "123e4567-e89b-12d3-a456-426614174000" },
      body: {},
      user: { id: "user-1" },
    } as unknown as AuthenticatedRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    await confirmTimetableEntryHandler(req, res, next);

    expect(next).toHaveBeenCalledWith(serviceError);
  });
});