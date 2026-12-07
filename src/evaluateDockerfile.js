import { DockerfileParser } from 'dockerfile-ast';

const secretName = /(?:^|_)(?:password|passwd|secret|token|api_key|private_key|access_key)(?:_|$)/i;
const aptCommand = '(?:^|&&|;)[ \\t]*apt-get[ \\t]+';
const aptInstall = new RegExp(aptCommand + 'install\\b');
const aptUpdate = new RegExp(aptCommand + 'update\\b');

export function evaluateDockerfile(source) {
  const instructions = DockerfileParser.parse(source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')).getInstructions();
  const findings = [];
  const stages = new Map();
  let stage;

  function report(severity, title, fix, instruction) {
    const line = instruction && instruction.getInstructionRange().start.line + 1;
    findings.push({ severity, title, fix, line });
  }

  for (const instruction of instructions) {
    const keyword = instruction.getKeyword();
    const args = (instruction.getArgumentsContent() || '').trim();

    if (keyword === 'FROM') {
      const image = instruction.getImage();
      const name = instruction.getBuildStage()?.toLowerCase();
      const base = image && stages.get(image.toLowerCase());
      if (name && stages.has(name)) {
        report('error', 'Build stage name is repeated', 'Give each stage a unique name and update its references.', instruction);
      }
      if (!image) {
        report('error', 'Base image is missing', 'Add an image reference or a previous stage name after FROM.', instruction);
      } else if (!base && image !== 'scratch' && !image.includes('$') && !instruction.getImageDigest()) {
        const tag = instruction.getImageTag();
        if (!tag || tag === 'latest') {
          report('warning', 'Base image uses the floating latest tag', 'Choose an explicit version tag. Pin a digest if builds need identical base image contents.', instruction);
        }
      }
      stage = { from: instruction, user: base?.user, absoluteWorkdir: base?.absoluteWorkdir, commands: new Set() };
      if (name) stages.set(name, stage);
      continue;
    }

    if (keyword === 'ARG' || keyword === 'ENV') {
      if (instruction.getProperties().some(property => secretName.test(property.getName()))) {
        report('warning', 'Possible credential in ARG or ENV', 'Use a BuildKit secret mount for build credentials. Provide runtime secrets through the deployment environment.', instruction);
      }
    }

    if (keyword === 'MAINTAINER') {
      report('tip', 'MAINTAINER is deprecated', 'Use the org.opencontainers.image.authors label for author metadata.', instruction);
    }

    if (!stage) continue;

    if (keyword === 'USER' && args) {
      stage.user = { value: args.split(':')[0], instruction };
    }

    if (keyword === 'WORKDIR' && args) {
      if (/^(?:\/|[a-z]:[\\/])/i.test(args)) {
        stage.absoluteWorkdir = true;
      } else if (!stage.absoluteWorkdir && !args.includes('$')) {
        report('warning', 'Working directory depends on the base image', 'Set an absolute WORKDIR before using relative paths.', instruction);
      }
    }

    if (keyword === 'CMD' || keyword === 'ENTRYPOINT' || keyword === 'HEALTHCHECK') {
      if (stage.commands.has(keyword)) {
        report('warning', keyword + ' is repeated in this stage', 'Keep the intended instruction. Docker uses the last occurrence in a stage.', instruction);
      }
      stage.commands.add(keyword);
    }

    if ((keyword === 'CMD' || keyword === 'ENTRYPOINT') && args) {
      if (!args.startsWith('[')) {
        report('tip', 'Use exec form for ' + keyword, 'Use a JSON array, such as ["node", "server.js"], so the process can receive signals directly. Keep shell form when you need shell features.', instruction);
      } else {
        try {
          const values = JSON.parse(args);
          if (!values.every(value => typeof value === 'string')) throw new Error();
        } catch {
          report('warning', keyword + ' looks like an invalid JSON array', 'Use double quotes around each argument and remove trailing commas, or use intentional shell form.', instruction);
        }
      }
    }

    if (keyword === 'COPY') {
      const from = instruction.getFromFlag()?.getValue()?.toLowerCase();
      if (from && stages.get(from) === stage) {
        report('error', 'COPY references its own stage', 'Copy from a different stage, a named context, or an external image.', instruction);
      }
    }

    if (keyword === 'RUN' && !instruction.getHeredocs().length) {
      const command = args.replace(/^(?:--[^\s]+\s+)*/, '');
      if (aptInstall.test(command)) {
        const update = command.search(aptUpdate);
        if (update < 0 || update > command.search(aptInstall)) {
          report('warning', 'apt-get install may use stale package lists', 'Run apt-get update before apt-get install in the same RUN instruction.', instruction);
        }
      }
    }
  }

  if (!stage) {
    report('error', 'No FROM instruction found', 'Provide a Dockerfile with at least one FROM instruction. Use FROM scratch for an empty base.');
  } else if (!stage.user) {
    report('tip', 'Verify the runtime user', 'The final stage has no explicit USER in its Dockerfile lineage. Check the base image user and set an unprivileged user if the app can run with one.', stage.from);
  } else if (/^(?:root|0+)$/i.test(stage.user.value)) {
    report('warning', 'Final stage explicitly runs as root', 'If the application supports it, switch to an unprivileged user after installing dependencies and grant access to required paths.', stage.user.instruction);
  }

  return findings;
}
