var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { promises as fs } from 'node:fs';
import { spawn } from 'node:child_process';
function editorDevApi() {
    return {
        name: 'editor-dev-api',
        apply: 'serve',
        configureServer: function (server) {
            var _this = this;
            server.middlewares.use('/__editor/save', function (req, res) { return __awaiter(_this, void 0, void 0, function () {
                var body;
                var _this = this;
                return __generator(this, function (_a) {
                    if (req.method !== 'POST') {
                        res.statusCode = 405;
                        res.end('Method Not Allowed');
                        return [2 /*return*/];
                    }
                    body = '';
                    req.on('data', function (chunk) {
                        body += chunk;
                    });
                    req.on('end', function () { return __awaiter(_this, void 0, void 0, function () {
                        var target, e_1;
                        return __generator(this, function (_a) {
                            switch (_a.label) {
                                case 0:
                                    _a.trys.push([0, 2, , 3]);
                                    target = path.resolve(__dirname, 'src', 'data', 'slides.json');
                                    return [4 /*yield*/, fs.writeFile(target, body, 'utf8')];
                                case 1:
                                    _a.sent();
                                    res.statusCode = 200;
                                    res.setHeader('Content-Type', 'application/json');
                                    res.end(JSON.stringify({ ok: true }));
                                    return [3 /*break*/, 3];
                                case 2:
                                    e_1 = _a.sent();
                                    res.statusCode = 500;
                                    res.end(String(e_1));
                                    return [3 /*break*/, 3];
                                case 3: return [2 /*return*/];
                            }
                        });
                    }); });
                    return [2 /*return*/];
                });
            }); });
            server.middlewares.use('/__editor/load', function (_req, res) { return __awaiter(_this, void 0, void 0, function () {
                var target, content, e_2;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0:
                            _a.trys.push([0, 2, , 3]);
                            target = path.resolve(__dirname, 'src', 'data', 'slides.json');
                            return [4 /*yield*/, fs.readFile(target, 'utf8')];
                        case 1:
                            content = _a.sent();
                            res.setHeader('Content-Type', 'application/json');
                            res.end(content);
                            return [3 /*break*/, 3];
                        case 2:
                            e_2 = _a.sent();
                            res.statusCode = 500;
                            res.end(String(e_2));
                            return [3 /*break*/, 3];
                        case 3: return [2 /*return*/];
                    }
                });
            }); });
            server.middlewares.use('/__editor/list-images', function (_req, res) { return __awaiter(_this, void 0, void 0, function () {
                var dir, files, pngs, e_3;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0:
                            _a.trys.push([0, 2, , 3]);
                            dir = path.resolve(__dirname, 'public', 'images');
                            return [4 /*yield*/, fs.readdir(dir)];
                        case 1:
                            files = _a.sent();
                            pngs = files.filter(function (f) { return f.toLowerCase().endsWith('.png'); });
                            res.setHeader('Content-Type', 'application/json');
                            res.end(JSON.stringify(pngs));
                            return [3 /*break*/, 3];
                        case 2:
                            e_3 = _a.sent();
                            res.statusCode = 500;
                            res.end(String(e_3));
                            return [3 /*break*/, 3];
                        case 3: return [2 /*return*/];
                    }
                });
            }); });
            server.middlewares.use('/__editor/run-build-puzzles', function (req, res) { return __awaiter(_this, void 0, void 0, function () {
                var proc, out;
                return __generator(this, function (_a) {
                    if (req.method !== 'POST') {
                        res.statusCode = 405;
                        res.end('Method Not Allowed');
                        return [2 /*return*/];
                    }
                    proc = spawn('node', ['scripts/build-puzzles.mjs'], {
                        cwd: __dirname,
                        stdio: 'pipe',
                    });
                    out = '';
                    proc.stdout.on('data', function (d) { return (out += d.toString()); });
                    proc.stderr.on('data', function (d) { return (out += d.toString()); });
                    proc.on('close', function (code) {
                        res.statusCode = code === 0 ? 200 : 500;
                        res.setHeader('Content-Type', 'text/plain');
                        res.end(out);
                    });
                    return [2 /*return*/];
                });
            }); });
        },
    };
}
export default defineConfig({
    plugins: [react(), editorDevApi()],
    base: './',
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
    build: {
        outDir: 'dist',
        assetsInlineLimit: 0,
    },
});
