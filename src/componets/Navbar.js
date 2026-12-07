import React, { useState } from 'react';
import classNames from 'classnames';
import AppModes from '../config';
import { useStateValue, initializeFormData } from '../state';
import '../assets/gh-fork-ribbon.css';
import logoImage from '../assets/docker-logo.png';

const Logo = () => (
  <img src={logoImage} alt="docker-logo" width={50} height={50} />
);

const Burger = (props) => (
  <button
    type="button"
    aria-label="menu"
    aria-controls="navbarBasicExample"
    {...props}
  >
    <span aria-hidden="true" />
    <span aria-hidden="true" />
    <span aria-hidden="true" />
  </button>
);

const GithubRibbon = () => (
  <a
    className="github-fork-ribbon is-hidden-touch"
    href="https://github.com/MiguelSavignano/docker-app-generator"
    data-ribbon="Fork me on GitHub"
    title="Fork me on GitHub"
  >
    Fork me on GitHub
  </a>
);

export const Navbar = ({ evaluating = false, onViewChange }) => {
  const [{ appMode }, dispatch] = useStateValue();
  const [active, toogleNavbar] = useState(false);
  const [selectedItem, setSelectedItem] = useState(appMode.label);

  const onClickNavbatItem = ({ name, label }) => () => {
    const form = initializeFormData(AppModes[name]);
    setSelectedItem(label);
    dispatch({ form, appMode: AppModes[name] });
    onViewChange?.(false);
    toogleNavbar(false);
  };

  return (
    <nav
      className="navbar is-fixed-top is-link test"
      role="navigation"
      aria-label="main navigation"
    >
      <div className="navbar-brand">
        <a className="navbar-item" href="/">
          <Logo />
        </a>
        <Burger
          className={classNames('navbar-burger burger', {
            'is-active': active,
          })}
          onClick={() => toogleNavbar(!active)}
          aria-expanded={active}
        />
      </div>
      <div
        id="navbarBasicExample"
        className={classNames('navbar-menu', {
          'is-active': active,
        })}
      >
        <div className="navbar-start">
          {Object.values(AppModes).map(({ name, label }) => (
            <button
              type="button"
              key={label}
              className={classNames('navbar-item app-nav-button', {
                'is-active': !evaluating && selectedItem === label,
              })}
              aria-current={!evaluating && selectedItem === label ? 'page' : undefined}
              onClick={onClickNavbatItem({ name, label })}
            >
              {label}
            </button>
          ))}
          {onViewChange && (
            <button
              type="button"
              className={classNames('navbar-item app-nav-button', { 'is-active': evaluating })}
              aria-current={evaluating ? 'page' : undefined}
              onClick={() => {
                onViewChange(true);
                toogleNavbar(false);
              }}
            >
              Dockerfile evaluator
            </button>
          )}
        </div>
      </div>
      <div className="navbar-end">
        <div className="navbar-item">
          <GithubRibbon />
        </div>
      </div>
    </nav>
  );
};
