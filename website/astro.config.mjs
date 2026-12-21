import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://openlabaiverification.github.io",
  base: "/poc_hardware_aligned_zkp",
  trailingSlash: "always",
  integrations: [
    starlight({
      title: "Hardware-Aligned ZK Inference",
      description:
        "Bit-exact sampled verification of NVIDIA H100 transformer inference with Plonky3 STARK proofs.",
      favicon: "/favicon.svg",
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/OpenLabAIVerification/poc_hardware_aligned_zkp",
        },
      ],
      customCss: [
        "@fontsource-variable/public-sans/index.css",
        "@fontsource-variable/jetbrains-mono/index.css",
        "./src/styles/custom.css",
      ],
      head: [
        {
          tag: "meta",
          attrs: {
            property: "og:type",
            content: "website",
          },
        },
        {
          tag: "meta",
          attrs: {
            name: "theme-color",
            content: "#1b3bff",
          },
        },
      ],
      sidebar: [
        {
          label: "Start",
          items: [
            { label: "Protocol overview", slug: "protocol/overview" },
            { label: "Quickstart and H100 setup", slug: "getting-started/quickstart" },
          ],
        },
        {
          label: "Protocol",
          items: [
            { label: "Commitments (W, R1, R2, T)", slug: "protocol/commitments" },
            { label: "Elements and sampling", slug: "protocol/elements-and-sampling" },
            { label: "Decode and batched requests", slug: "protocol/decode" },
          ],
        },
        {
          label: "STARK circuits",
          items: [
            { label: "Zero-knowledge proofs", slug: "circuits/zero-knowledge-proofs" },
            { label: "Testing circuit constraints", slug: "circuits/constraint-tests" },
          ],
        },
        {
          label: "Benchmarks and studies",
          items: [
            { label: "Measured results", slug: "benchmarks/results" },
            { label: "Proving cost model", slug: "benchmarks/proving-cost" },
            { label: "Decode emulator checks", slug: "benchmarks/decode-validation" },
            { label: "vLLM serving overhead", slug: "benchmarks/vllm-overhead" },
          ],
        },
        {
          label: "Reference",
          items: [
            { label: "Security and soundness scope", slug: "reference/security" },
            { label: "Third-party notices", slug: "reference/third-party-notices" },
            {
              label: "Machine-readable llms.txt",
              link: "https://openlabaiverification.github.io/poc_hardware_aligned_zkp/llms.txt",
            },
          ],
        },
      ],
      tableOfContents: {
        minHeadingLevel: 2,
        maxHeadingLevel: 3,
      },
      pagination: true,
      lastUpdated: false,
    }),
  ],
});
