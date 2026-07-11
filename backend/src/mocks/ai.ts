import { vi } from "vitest";

vi.mock("ai", async () => {
    const actual = await vi.importActual("ai");
    return {
        ...actual,
        generateObject: vi.fn(),
    };
});

/*
-What the files does is that whenever any file in this test run tries to import the AI sdk, it is not given the
real package, the fake/mock version is instead provided.

*/