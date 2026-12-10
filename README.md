# forms-acceptance-tests

The template to create a service that runs WDIO tests against an environment.

- [forms-acceptance-tests](#forms-acceptance-tests)
  - [Local Development](#local-development)
    - [Requirements](#requirements)
      - [Node.js](#nodejs)
    - [Setup](#setup)
    - [Running local tests](#running-local-tests)
    - [Running the Playwright tests in parallel](#running-the-playwright-tests-in-parallel)
    - [Running on GitHub](#running-on-github)
  - [Licence](#licence)
    - [About the licence](#about-the-licence)

## Local Development

### Requirements

#### Node.js

Please install [Node.js](http://nodejs.org/) `>= v24` and [npm](https://nodejs.org/) `>= v12`. You will find it
easier to use the Node Version Manager [nvm](https://github.com/creationix/nvm)

To use the correct version of Node.js for this application, via nvm:

```bash
nvm use
```

### Setup

Install application dependencies:

```bash
npm install
```

### Running local tests

Start the Forms test harness by doing the following:

- Clone https://github.com/DEFRA/forms-development-tools
- `cd test-harness`
- `./run-harness.sh`

You can supply an optional parameter to `./run-harness.sh` to prevent forms-designer from being launched. This would be if you wanted to run your own forms-designer say from a branch other than main.
To prevent forms-designer from being started, use:

```
./run-harness.sh omit-designer
```

Once it has started (usually takes around 10 seconds once all Docker images have been downloaded), you can run the acceptance tests in this repository by doing

```bash
npm run test
```

### Running the Playwright tests in parallel

The Playwright tests run with 1 worker by default, locally and in CI. To run them in parallel, ask for up to
3 workers:

```bash
npm run test:playwright -- --workers 3
```

Each worker signs in to forms-designer as its own user. Workers that share a sign-in break each other's
tests, because the designer keeps work in progress (such as the answers in the create-form journey) in the
user's session. Two workers signed in as the same user overwrite each other's answers.

How it works:

- **Who signs in.** With more than one worker, worker N signs in as the mock OIDC user `acceptance-N+1`
  (`acceptance-1`, `acceptance-2`, `acceptance-3`, all with the password `password`). These users come with
  the test harness in forms-development-tools (`oidc-config` `users.yml` and `seed-users.json`). With one
  worker (the default) the `AUTH_EMAIL`, `AUTH_PASSWORD` and `AUTH_DISPLAY_NAME` user from
  `.env` is used instead, as before.
- **Signing in once.** `global-setup.ts` signs every user in before the tests start and saves each session
  to `playwright/.auth/user-<worker index>.json`, with a `user-<worker index>.meta.json` file that records
  who the session belongs to. A saved session is reused if it is less than 20 minutes old and belongs to
  the same user, so repeated runs skip the sign-in.
- **Picking up the session.** Playwright loads `playwright.config.cjs` again in every worker with
  `TEST_PARALLEL_INDEX` set, so each worker's `storageState` points at its own session file.
- **Checking the signed-in user in a test.** Use `currentUser()` from `tests/utils/users.ts` rather than
  `AUTH_DISPLAY_NAME`, which is only right with one worker.

The user list lives in `tests/utils/users.ts`. To run more than 3 workers, add more `acceptance-N` users to
forms-development-tools and raise `ACCEPTANCE_USER_COUNT`. Asking for more workers than there are users
fails at the start of the run with a message saying so.

If tests fail because a session is out of date (for example after the harness restarts), delete
`playwright/.auth/` and run again to sign in afresh.

### Running on GitHub

The acceptance tests can be run as a Github workflow.

- Navigate to https://github.com/DEFRA/forms-acceptance-tests/actions/workflows/journey-tests.yml
- Click the 'Run workflow' button on the top right of the table
- Select the default 'main' branch
- Optionally, enter a commit hash for forms-designer (if you want forms-designer to by built from that commit as opposed to using the latest Docker image)
- Click 'Run workflow'

This starts the workflow job and the progress can be followed by viewing the log. The workflow usually take about 3 - 4 mins to complete.

Once completed, you can examine the artifacts by navigating into the workflow run. Artifacts are listed at the bottom of the screen. Download the `allure-report`, unzip it, and open `index.html` for the results in a drill-down web page.

## Licence

THIS INFORMATION IS LICENSED UNDER THE CONDITIONS OF THE OPEN GOVERNMENT LICENCE found at:

<http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3>

The following attribution statement MUST be cited in your products and applications when using this information.

> Contains public sector information licensed under the Open Government licence v3

### About the licence

The Open Government Licence (OGL) was developed by the Controller of Her Majesty's Stationery Office (HMSO) to enable
information providers in the public sector to license the use and re-use of their information under a common open
licence.

It is designed to encourage use and re-use of information freely and flexibly, with only a few conditions.
