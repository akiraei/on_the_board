# ontheboard Landing Site

정적 마케팅 사이트 - Astro + Tailwind CSS

## 도메인 구조

- `ontheboard.com` → 이 랜딩 사이트 (정적)
- `app.ontheboard.com` → 앱 (frontend)
- `개발 환경

```bash
npm install
npm run dev
```

http://localhost:4321 에서 확인

## 빌드

```bash
npm run build
```

정적 파일이 `dist/` 폴더에 생성됩니다.

## Docker

```bash
# 빌드
docker build -t ontheboard-landing .

# 실행
docker run -p 80:80 ontheboard-landing
```

## 기술 스택

- **Astro** - 정적 사이트 생성
- **Tailwind CSS** - 스타일링
- **TypeScript** - 타입 안정성
- **Nginx** - 프로덕션 서버 to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
