/*
 * @FilePath: webpack.config.js
 * @Author: wanglx
 * @Date: 2025-02-14 13:42:46
 * @LastEditors: liuq
 * @LastEditTime: 2025-11-12 20:41:09
 * @Description:
 */
const path = require("path");
const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const { CleanWebpackPlugin } = require("clean-webpack-plugin");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const CopyWebpackPlugin = require("copy-webpack-plugin");
const TerserPlugin = require("terser-webpack-plugin");
const WebpackObfuscator = require("webpack-obfuscator");
module.exports = (env, argv) => {
  const isProduction = argv.mode === "production";

  return {
    entry: "./src/main.ts",
    output: {
      filename: "main.js",
      path: path.resolve(__dirname, "dist"),
      library: "smap",
      libraryTarget: "umd",
      globalObject: "this",
    },
    resolve: {
      extensions: [".ts", ".tsx", ".js"],
    },
    externals: isProduction
      ? {
          three: "THREE",
          "mapbox-gl": "mapboxgl",
          "threebox-plugin": "threebox-plugin",
          echarts: "echarts",
          earcut: "earcut",
          "@turf/turf": "turf"
        }
      : {},
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          use: "ts-loader",
          exclude: path.resolve(__dirname, "./node_modules"),
          include: path.resolve(__dirname, "./src"),
        },
        {
          test: /\.s[ac]ss$/i,
          use: [
            isProduction ? MiniCssExtractPlugin.loader : "style-loader",
            "css-loader",
            {
              loader: "sass-loader",
              options: {},
            },
          ],
        },
        {
          test: /\.(png|jpe?g|gif|svg)$/i,
          use: [
            {
              loader: "url-loader",
              options: {
                limit: 8192,
                name: "[name].[ext]",
                outputPath: "assets/",
              },
            },
          ],
        },
        {
          test: /\.(woff|woff2|eot|ttf|otf)$/,
          use: ["file-loader"],
        },
      ],
    },
    plugins: [
      new CleanWebpackPlugin(),
      ...(isProduction
        ? [new MiniCssExtractPlugin({ filename: "[name].min.css" })]
        : []),
      new HtmlWebpackPlugin({
        template: path.join(__dirname, "index.html"),
        filename: "index.html",
      }),

      new CopyWebpackPlugin({
        patterns: [
          {
            from: path.join(__dirname, "public"),
            to: path.join(__dirname, "dist"),
          },
        ],
      }),
      isProduction
        ? new WebpackObfuscator(
            {
              rotateStringArray: false,
              stringArray: false,
              stringArrayThreshold: 0.75,
              controlFlowFlattening: false,
              controlFlowFlatteningThreshold: 0.5,
              numbersToExpressions: false,
              simplify: false,
              disableConsoleOutput: false,
              identifierNamesGenerator: "hexadecimal",
              transformObjectKeys: false,
              selfDefending: false,
            },
            ["node_modules"]
          )
        : null,
    ].filter(Boolean),
    mode: isProduction ? "production" : "development",
    devtool: isProduction ? false : "inline-source-map",
    // devtool: isProduction ? false : 'source-map',
    devServer: {
      static: {
        directory: path.join(__dirname, "dist"),
      },
      compress: true,
      port: 9000,
      hot: true,
      proxy: {
        "/mapbox_tiles": {
          target: "http://10.1.108.214/",
          changeOrigin: true,
          // rewrite: (path) => path.replace(/^\/mapbox_tiles/, "")
        },
        '/low-altitude-economys': {
          target: 'https://wtxm.geovisearth.com/',
          changeOrigin: true,
          // rewrite: (path) => path.replace(envs.VITE_API_URL, '')
        },
        "/met-database-backed": {
          target: "http://http://10.1.108.214:8888/",
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/met-database-backed/, "")
        },
        "/3Dtiles": {
          target: "https://skdsj.geovisearth.com/121nginx8311/",
          changeOrigin: true,
          //  rewrite: (path) => path.replace(/^\/build/, "")
        },
      },
    },
  };
};
