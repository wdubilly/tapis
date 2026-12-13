import { CompressedTexture, RGBA_ASTC_4x4_Format, RGBA_ETC2_EAC_Format, SRGBColorSpace } from "three";
import { Window } from "happy-dom";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { describe, expect, it, vi } from "../../helpers/vitest.js";
import { readFileSync } from "node:fs";
import { KTX2 } from "../../../ville/js/city/material-library.js";
import { TRANSCODER_PATH, createKtx2Loader, ktx2Texture, probeRenderer, textureLoader } from "../../../ville/js/city/material-ktx2.js";
const doc = new Window().document;
const loaded = () => {
    const texture = new CompressedTexture([{ data: new Uint8Array(16), width: 4, height: 4 }], 4, 4, RGBA_ETC2_EAC_Format);
    texture.colorSpace = SRGBColorSpace;
    return texture;
};
describe("textures KTX2 des matériaux locaux", () => {
    it("APP-012: rend tout de suite une texture vide, la remplit (format GPU, mipmaps, espace de couleur) quand le transcodage finit", () => {
        let done = () => undefined;
        let bytes = new ArrayBuffer(0);
        const loader = { parse: (buffer, onLoad) => { bytes = buffer; done = onLoad; } };
        const texture = ktx2Texture(loader, `${KTX2}AQID`);
        expect([texture.mipmaps.length, texture.format, texture.version]).toEqual([0, RGBA_ASTC_4x4_Format, 0]);
        expect([...new Uint8Array(bytes)]).toEqual([1, 2, 3]);
        const source = loaded();
        done(source);
        expect(texture.mipmaps).toBe(source.mipmaps);
        expect([texture.format, texture.colorSpace, texture.generateMipmaps, texture.version]).toEqual([RGBA_ETC2_EAC_Format, SRGBColorSpace, false, 1]);
    });
    it("QUA-002 APP-012: un KTX2 illisible est dit, jamais avalé, et la texture reste vide", () => {
        const loader = { parse: (_bytes, _ok, onError) => { onError(new Error("corrompu")); } };
        const fail = vi.fn();
        expect(ktx2Texture(loader, `${KTX2}AAAA`, fail).version).toBe(0);
        expect(fail).toHaveBeenCalledWith("texture KTX2 illisible : Error: corrompu");
        const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
        ktx2Texture(loader, `${KTX2}AAAA`);
        expect(error).toHaveBeenCalledWith("texture KTX2 illisible : Error: corrompu");
        error.mockRestore();
    });
    it("APP-012: le chargeur de l'accueil crée le chargeur KTX2 à la première texture KTX2 seulement ; un JPEG passe par le document", () => {
        const parse = vi.fn();
        const make = vi.fn(() => ({ parse }));
        const textures = textureLoader(doc, make);
        expect(textures("data:image/jpeg;base64,AAAA").image.ownerDocument).toBe(doc);
        expect(make).not.toHaveBeenCalled();
        textures(`${KTX2}AAAA`);
        textureLoader(doc, make)(`${KTX2}BBBB`); // une autre ville : le même chargeur
        expect(make).toHaveBeenCalledExactlyOnceWith(doc);
        expect(parse).toHaveBeenCalledTimes(2);
    });
    it("APP-012: sonde les formats compressés d'un contexte GL jetable ; sans contexte, aucun format compressé", () => {
        const gl = { getExtension: (name) => (name === "WEBGL_compressed_texture_astc" ? { getSupportedProfiles: () => ["ldr"] } : null) };
        const { extensions } = probeRenderer(gl);
        expect([extensions.has("WEBGL_compressed_texture_astc"), extensions.has("WEBGL_compressed_texture_etc")]).toEqual([true, false]);
        expect(extensions.get("WEBGL_compressed_texture_astc")).toEqual({ getSupportedProfiles: expect.any(Function) });
        for (const none of [null, {}])
            expect([probeRenderer(none).extensions.has("x"), probeRenderer(none).extensions.get("x")]).toEqual([false, undefined]);
    });
    it("APP-012: le chargeur réel lit le transcodeur servi avec la page, jamais un autre serveur", () => {
        const path = vi.spyOn(KTX2Loader.prototype, "setTranscoderPath");
        const detect = vi.spyOn(KTX2Loader.prototype, "detectSupport").mockReturnThis();
        createKtx2Loader(doc);
        createKtx2Loader(doc, "/autre/");
        expect(path.mock.calls).toEqual([[TRANSCODER_PATH], ["/autre/"]]);
        expect(TRANSCODER_PATH).toBe("ville/basis/");
        expect(detect).toHaveBeenCalledTimes(2);
        vi.restoreAllMocks();
    });
});
describe("transcodeur KTX2 servi avec la page", () => {
    it("APP-012: les deux fichiers du transcodeur sont dans ville/basis/, copiés de la version de three.js installée", () => {
        const here = (name) => readFileSync(new URL(`../../../ville/basis/${name}`, import.meta.url));
        const three = (name) => readFileSync(new URL(`../../../node_modules/three/examples/jsm/libs/basis/${name}`, import.meta.url));
        expect(here("basis_transcoder.wasm").subarray(0, 4)).toEqual(Buffer.from([0, 0x61, 0x73, 0x6d]));
        for (const name of ["basis_transcoder.js", "basis_transcoder.wasm"]) expect(here(name).equals(three(name))).toBe(true);
    });
});
