import { describe, expect, it } from "../../helpers/vitest.js";
const fresh = (tag) => import(`../../../ville/js/city/engine-version.js?${tag}`);
describe("empreinte du moteur", () => {
    it("MEM-002: sans compilation, c'est « dev » ; la version en ligne la pose (tools/build.mjs)", async () => {
        expect((await fresh("sans")).ENGINE_V).toBe("dev");
        globalThis.__ENGINE_V__ = "abc123def456";
        try {
            expect((await fresh("avec")).ENGINE_V).toBe("abc123def456");
        }
        finally {
            delete globalThis.__ENGINE_V__;
        }
    });
});
