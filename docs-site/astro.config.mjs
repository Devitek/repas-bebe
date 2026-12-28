// @ts-check
import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'

const REPO = 'https://github.com/Devitek/repas-bebe'

export default defineConfig({
  site: 'https://devitek.github.io',
  base: '/repas-bebe',
  integrations: [
    starlight({
      title: 'Repas Bébé',
      description: 'Self-hosted baby food planner: scan jars, track stock, plan varied weekly menus.',
      logo: { src: './src/assets/logo.svg', alt: 'Repas Bébé' },
      favicon: '/favicon.svg',
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        fr: { label: 'Français', lang: 'fr' },
      },
      social: [{ icon: 'github', label: 'GitHub', href: REPO }],
      editLink: { baseUrl: `${REPO}/edit/main/docs-site/` },
      customCss: ['@fontsource-variable/figtree', '@fontsource/jetbrains-mono/500.css', './src/styles/theme.css'],
      sidebar: [
        {
          label: 'Start',
          translations: { fr: 'Démarrer' },
          items: [
            { slug: 'start/introduction' },
            { slug: 'start/install' },
            { slug: 'start/configuration' },
            { slug: 'start/maintenance' },
          ],
        },
        {
          label: 'Guides',
          translations: { fr: 'Guides' },
          items: [
            { slug: 'guides/profiles' },
            { slug: 'guides/menu' },
            { slug: 'guides/scanning' },
            { slug: 'guides/stock' },
            { slug: 'guides/inventory' },
            { slug: 'guides/ratings' },
            { slug: 'guides/install-phone' },
          ],
        },
        {
          label: 'Shared corrections',
          translations: { fr: 'Base partagée' },
          items: [{ slug: 'shared-data' }, { slug: 'shared-data/explore' }, { slug: 'shared-data/format' }],
        },
        {
          label: 'Project',
          translations: { fr: 'Projet' },
          items: [{ slug: 'project/contributing' }, { slug: 'project/privacy' }],
        },
      ],
    }),
  ],
})
