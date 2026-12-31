<h1 align="center" id="title">Portfolio</h1>

<p align="center"><img src="https://socialify.git.ci/orlifera/portfolio/image?font=Jost&amp;language=1&amp;name=1&amp;owner=1&amp;pattern=Solid&amp;theme=Dark" alt="project-image"></p>

<h2>🚀 Demo</h2>

[https://orlandoferazzani.dev](https://orlandoferazzani.dev)

<h2>🧐 Features</h2>

Here're some of the project's best features:

- Auto-send email form
- Real time Spotify turntable: the look of [Vinyl](https://vinyl-desktop.netlify.app), playing along with what I'm listening to

<h2>💻 Built with</h2>

Technologies used in the project:

- Next.JS
- TailwindCSS
- Typescript
- ShadCn/ui
- Aceternity

<h2>🎧 The turntable</h2>

The last section asks Spotify what is playing, through `/api/listening`. It needs three variables, locally in `.env.local` and on Netlify:

- `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`: from an app at [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard), with the Web API and the redirect URI `http://127.0.0.1:8888/callback`.
- `SPOTIFY_REFRESH_TOKEN`: written to `.env.local` by `node scripts/spotify-connect.mjs`, which signs in once.

Spotify ends the sign-in after 180 days: run the script again then and update the variable on Netlify. Without the variables the turntable is simply off. While developing, `/?demo=playing` (or `paused`, `last`, `off`) shows a state without an account.

## License

[MIT](LICENSE).
