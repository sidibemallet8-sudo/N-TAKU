import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', '.playwright-cli/**/*', 'backend/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
