// Node 22 는 `node --test tools/__tests__/` 의 폴더를 모듈로 읽는다. package.json 의 main 이 이 파일을 가리켜 모든 테스트를 부른다.
import { readdirSync } from 'node:fs';

const names = readdirSync(new URL('.', import.meta.url)).filter((name) => name.endsWith('.test.mjs'));

await Promise.all(names.map((name) => import(`./${name}`)));
