import React, { useState } from 'react';
import 'bulma/css/bulma.css';
import { Questions } from './componets/Questions';
import { FilesTabs } from './componets/FilesTabs';
import { Navbar } from './componets/Navbar';
import { DockerfileEvaluator } from './componets/DockerfileEvaluator';
import AppModes from './config';
import { StateProvider, initializeFormData, useStateValue } from './state';
import './assets/App.css';
import './assets/vendor/font-awesome-4.7.0/css/font-awesome.css';

function App() {
  const DEFAULT_APP = 'react-create-app';
  const [evaluating, setEvaluating] = useState(false);

  const initialState = {
    form: initializeFormData(AppModes[DEFAULT_APP]),
    appMode: AppModes[DEFAULT_APP],
  };
  return (
    <StateProvider initialState={initialState}>
      <div className="Navbar">
        <Navbar evaluating={evaluating} onViewChange={setEvaluating} />
      </div>
      <div hidden={!evaluating}>
        <DockerfileEvaluator />
      </div>
      <div hidden={evaluating}>
        <div className="columns">
          <div className="section column">
            <HeaderMessage />
            <div className="columns">
              <div className="column is-half">
                <Questions />
              </div>
              <div className="column is-half">
                <FilesTabs />
              </div>
            </div>
          </div>
        </div>
      </div>
    </StateProvider>
  );
}

export const HeaderMessage = () => {
  const [{ appMode }] = useStateValue();

  if (appMode.description) {
    return (
      <div
        className="notification"
        dangerouslySetInnerHTML={{ __html: appMode.description }}
      ></div>
    );
  }

  return (
    <div className="notification">
      Generate the necessary files to dockerize a{' '}
      <strong>{appMode.label} </strong>.
    </div>
  );
};

export default App;
