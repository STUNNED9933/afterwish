// Every build as JSON ([class, subclass, in its form]), for tools that are not written in JavaScript (tools/playtest/skills.py).
import { builds } from './harness.mjs';
console.log(JSON.stringify(builds().map((b) => [b.cls, b.spec, b.form])));
