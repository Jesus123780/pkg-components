module.exports = {
    "env": {
        "browser": true,
        "es2021": true,
        "node": true
    },
    "extends": [
        "standard-with-typescript",
        "plugin:react/recommended"
    ],
    "overrides": [
        {
            // Configuración específica para archivos de historias
            "files": ["*.stories.@(ts|tsx|js|jsx|mjs|cjs)"],
            "rules": {
                "storybook/hierarchy-separator": "error",
                "storybook/default-exports": "off"
            }
        },
        {
            // Storybook examples contain inferred callbacks and dynamic args.
            // Keep correctness rules, while avoiding application-level typing rules here.
            "files": ["stories/**/*.stories.tsx"],
            "rules": {
                "@typescript-eslint/consistent-type-assertions": "off",
                "@typescript-eslint/explicit-function-return-type": "off",
                "@typescript-eslint/no-unsafe-argument": "off"
            }
        },
        {
            // These files are CommonJS build data/scripts and remain runtime JS.
            "files": ["scripts/**/*.js", "increment-version.js"],
            "rules": {
                "@typescript-eslint/explicit-function-return-type": "off",
                "@typescript-eslint/no-var-requires": "off"
            }
        },
        {
            // This GridStack module is JavaScript-first; TS type-aware rules cannot infer its JSDoc.
            "files": ["stories/organisms/grid_stack_react_pure_js_module/**/*.js"],
            "rules": {
                "@typescript-eslint/explicit-function-return-type": "off",
                "@typescript-eslint/no-unsafe-argument": "off",
                "@typescript-eslint/prefer-nullish-coalescing": "off",
                "@typescript-eslint/prefer-optional-chain": "off",
                "@typescript-eslint/strict-boolean-expressions": "off"
            }
        }
    ],
    "parserOptions": {
        "ecmaVersion": "latest",
        "sourceType": "module",
        // Keep the compiler used by the components until the lint preset is migrated.
        "warnOnUnsupportedTypeScriptVersion": false
    },
    "settings": {
        "react": { "version": "detect" }
    },
    "plugins": [
        "react",
        "storybook"
    ],
    "rules": {
        // Its autofix adds `async` to callbacks such as useMemo or render helpers, turning
        // JSX into a Promise ("Unexpected Fiber popped" in Toast and CounterAnimation).
        "@typescript-eslint/promise-function-async": "off",
        'storybook/hierarchy-separator': 'off',
        "react/prop-types": "off",
        "react/no-unknown-property": "error",
        "react/jsx-uses-react": "off",
        "react/react-in-jsx-scope": "off",
        "no-unused-vars": "error", // Para detectar variables sin usar en JavaScript
        "@typescript-eslint/no-unused-vars": [
            "error",
            {
                "args": "after-used", // Detecta parámetros no usados
                "argsIgnorePattern": "^_", // Permite parámetros que inicien con "_"
                "vars": "all", // Detecta todas las variables no usadas
                "varsIgnorePattern": "^_" // Permite variables que inicien con "_"
            }
        ],
        "semi": ["error", "never"],
        "@typescript-eslint/no-confusing-void-expression": "off"
    }
}
