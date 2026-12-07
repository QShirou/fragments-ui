# Fragments UI

Fragments UI is a browser-based web app for signing in to and interacting with the Fragments microservice. After authentication, users can create text fragments, view their fragment list and metadata, and request a Markdown fragment as HTML. The UI sends requests to the microservice's versioned `/v1/fragments` API.

## Authentication

The app uses the Amazon Cognito Hosted UI for sign-in and sign-out. It relies on an existing, configured Cognito user pool and app client; it does not create or administer user pools. After sign-in, the app uses the user's Cognito ID token as a bearer token when calling the Fragments API.

## Current features

- Sign in and sign out through the Cognito Hosted UI.
- Create fragments using the supported text and JSON content types exposed by the UI.
- List the signed-in user's fragments with metadata.
- Retrieve Markdown fragments as HTML and show the converted output in the app.
- Build the static web app with Parcel and package it in an Nginx-based Docker image.

The current interface does not expose every operation available in the microservice API; for example, it does not currently provide controls for updating or deleting fragments.

## Configuration

The app reads these environment variables:

| Variable | Purpose |
| --- | --- |
| `AWS_COGNITO_POOL_ID` | Cognito user pool identifier. |
| `AWS_COGNITO_CLIENT_ID` | Cognito app client identifier. |
| `AWS_COGNITO_DOMAIN` | Cognito Hosted UI domain used for sign-out. |
| `OAUTH_SIGN_IN_REDIRECT_URL` | URL Cognito redirects to after sign-in. |
| `OAUTH_SIGN_OUT_REDIRECT_URL` | URL Cognito redirects to after sign-out. |
| `API_URL` | Fragments API base URL; defaults to `http://localhost:8080`. |

Configure the sign-in and sign-out callback URLs in the Cognito app client to match the redirect URLs used by the app. These values are bundled into the client-side app, so set them in the build environment and do not put secrets in frontend configuration.

## Run locally

Use Node.js 22 or later and npm. Set the required Cognito configuration and, if needed, `API_URL` in your environment before starting Parcel:

```sh
npm ci
npm start
```

Parcel serves the app in development mode. Open the local URL printed by Parcel in your browser. The Fragments API must also be running and reachable at `API_URL`.

To create a production build:

```sh
npm run build
```

## Docker

The repository includes a multi-stage Dockerfile that builds the static app with Parcel and serves the build output from Nginx. Build the image with:

```sh
docker build -t fragments-ui .
```

Because this is a static client app, Cognito and API configuration needs to be available when the app is built; it is not server-side configuration that can safely contain secrets.
