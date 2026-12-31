/* eslint-disable no-console */
const { spawn } = require("child_process");

const webpackCli = require.resolve("webpack/bin/webpack");

const webpack = spawn(
  process.execPath,
  [webpackCli, "--mode=development", "--watch"],
  {
    stdio: ["inherit", "pipe", "pipe"],
  },
);

webpack.on("error", (error) => {
  console.error("WEBPACK ERROR:", error);
  process.exit(1);
});

webpack.stdout.on("data", (chunk) => {
  const output = chunk.toString();
  console.log(output);

  if (process.send) {
    process.send(output);
  }
});

webpack.stderr.on("data", (chunk) => {
  const output = chunk.toString();
  console.error(output);

  if (process.send) {
    process.send(output);
  }
});

webpack.on("exit", (code) => {
  if (code !== 0) {
    console.error(`WEBPACK exited with code ${code}`);
    process.exitCode = code || 1;
  }
});
