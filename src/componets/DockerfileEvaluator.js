import React, { useRef, useState } from 'react';
import { evaluateDockerfile } from '../evaluateDockerfile';
import '../assets/Evaluator.css';

const maxSize = 256 * 1024;
const levels = [
  { id: 'error', label: 'Errors' },
  { id: 'warning', label: 'Warnings' },
  { id: 'tip', label: 'Tips' },
];
const example = `FROM node:latest
WORKDIR app
USER root
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
CMD npm start
`;

export function DockerfileEvaluator() {
  const [source, setSource] = useState('');
  const [filename, setFilename] = useState('');
  const [findings, setFindings] = useState(null);
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const editor = useRef(null);
  const fileRequest = useRef(0);

  function analyze(value) {
    setFindings(null);
    if (!value.trim() || value.includes('\0') || value.includes('\uFFFD')) {
      setError('Choose a non-empty Dockerfile saved as UTF-8 text.');
      return;
    }
    if (new Blob([value]).size > maxSize) {
      setError('Choose a Dockerfile that is 256 KB or smaller.');
      return;
    }
    setError('');
    try {
      setFindings(evaluateDockerfile(value));
    } catch {
      setError('The Dockerfile could not be read by the evaluator. Check the syntax and try again.');
    }
  }

  function replaceSource(value, name = '') {
    fileRequest.current += 1;
    setReading(false);
    setSource(value);
    setFilename(name);
    setError('');
    setFindings(null);
  }

  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;

    replaceSource('');
    if (file.size > maxSize) {
      setError('Choose a Dockerfile that is 256 KB or smaller.');
      return;
    }

    const request = fileRequest.current;
    setReading(true);
    try {
      const value = await file.text();
      if (request !== fileRequest.current) return;
      replaceSource(value, file.name);
      analyze(value);
    } catch {
      if (request !== fileRequest.current) return;
      setReading(false);
      setError('The file could not be opened. Try again or paste its contents.');
    }
  }

  function selectLine(line) {
    const input = editor.current;
    const lines = input.value.split('\n');
    const start = lines.slice(0, line - 1).reduce((offset, text) => offset + text.length + 1, 0);
    input.focus();
    input.setSelectionRange(start, start + lines[line - 1].length);
    const lineHeight = parseFloat(window.getComputedStyle(input).lineHeight);
    input.scrollTop = Math.max(0, (line - 3) * lineHeight);
  }

  return (
    <main className="docker-evaluator">
      <header className="evaluator-header">
        <h1>Dockerfile evaluator</h1>
        <p>Find common Dockerfile issues and see how to fix them.</p>
      </header>

      <div className="evaluator-grid">
        <section className="evaluator-panel" aria-labelledby="dockerfile-label">
          <div className="evaluator-panel-heading">
            <label id="dockerfile-label" htmlFor="dockerfile-source">Your Dockerfile</label>
            <button type="button" className="button is-small is-light" onClick={() => {
              replaceSource(example, 'Example Dockerfile');
              analyze(example);
            }}>Try an example</button>
          </div>
          <div className="evaluator-upload">
            <input id="dockerfile-upload" className="evaluator-file-input" type="file" onChange={upload} />
            <label className="button is-small is-outlined is-link" htmlFor="dockerfile-upload">Upload Dockerfile</label>
            <span>{reading ? 'Reading file…' : filename || 'Or paste the contents below'}</span>
          </div>
          <textarea
            ref={editor}
            id="dockerfile-source"
            aria-labelledby="dockerfile-label"
            value={source}
            onChange={event => replaceSource(event.target.value)}
            spellCheck={false}
            wrap="off"
            placeholder={'FROM node:22-slim\nWORKDIR /app\n…'}
          />
          <div className="evaluator-actions">
            <button type="button" className="button is-link" disabled={reading || !source.trim()} onClick={() => analyze(source)}>
              Evaluate Dockerfile
            </button>
            <span>Files stay in your browser.</span>
          </div>
          {error && <p className="evaluator-error" role="alert">{error}</p>}
        </section>

        <section className="evaluator-panel" aria-labelledby="dockerfile-results">
          <div className="evaluator-panel-heading">
            <h2 id="dockerfile-results">Evaluation results</h2>
          </div>
          <div role="status" className="evaluator-summary">
            {findings === null && <p>Upload or paste a Dockerfile to start.</p>}
            {findings && findings.length === 0 && <p className="evaluator-clear">No issues found by these checks.</p>}
            {findings && findings.length > 0 && levels.map(level => (
              <span className={'evaluator-count ' + level.id} key={level.id}>
                {level.label} <strong>{findings.filter(finding => finding.severity === level.id).length}</strong>
              </span>
            ))}
          </div>
          {findings && levels.map(level => (
            findings.filter(finding => finding.severity === level.id).map((finding, index) => (
              <article className={'evaluator-finding ' + level.id} key={level.id + index}>
                <div className="evaluator-finding-heading">
                  <h3>{finding.title}</h3>
                  {finding.line && <button className="button is-small is-light" type="button" onClick={() => selectLine(finding.line)}>Line {finding.line}</button>}
                </div>
                <p>{finding.fix}</p>
              </article>
            ))
          ))}
          <details className="evaluator-scope">
            <summary>What does this check?</summary>
            <p>These static checks cover base image tags, stage references, credential names, work directories, startup commands, runtime user configuration, and common apt-get usage. Build success, image vulnerabilities, and runtime behavior require separate checks.</p>
            <a href="https://docs.docker.com/build/building/best-practices/">Docker build best practices</a>
          </details>
        </section>
      </div>
    </main>
  );
}
