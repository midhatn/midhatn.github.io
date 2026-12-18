import { projects, stackLayers, heroStats, tickerItems } from '../data/projects';
import { archive } from '../data/archive';
import type { Project, StackLayer } from '../data/projects';
import type { ArchiveProject } from '../data/archive';
import { arProjects, arStack, arArchive, arTicker } from './content.ar';
import { en } from './ui.en';
import { ar } from './ui.ar';

export interface Content {
  projects: Project[];
  stackLayers: StackLayer[];
  archive: ArchiveProject[];
  heroStats: { value: string; label: string }[];
  tickerItems: string[];
}

export function getContent(locale: 'en' | 'ar'): Content {
  if (locale === 'en') {
    return {
      projects,
      stackLayers,
      archive,
      heroStats: heroStats.map((s, i) => ({ value: s.value, label: en.hero.statsLabels[i] ?? s.label })),
      tickerItems: [...tickerItems],
    };
  }
  const localizedProjects: Project[] = projects.map((p) => {
    const o = arProjects[p.id];
    if (!o) return p;
    return {
      ...p,
      nameAccent: o.nameAccent,
      category: o.category,
      hook: o.hook,
      description: o.description,
      metrics: p.metrics.map((m, i) => ({ value: m.value, label: o.metricLabels[i] ?? m.label })),
      tags: o.tags,
      links: p.links.map((l, i) => ({ ...l, label: o.linkLabels[i] ?? l.label })),
      artifactSub: o.artifactSub,
    };
  });
  const localizedStack: StackLayer[] = stackLayers.map((l) => {
    const o = arStack[l.id];
    if (!o) return l;
    return {
      ...l,
      name: o.name,
      short: o.short,
      tagline: o.tagline,
      description: o.description,
      projectLabels: l.projectLabels.map((pl, i) => ({ ...pl, label: o.projectLabels[i] ?? pl.label })),
    };
  });
  const localizedArchive: ArchiveProject[] = archive.map((a) => ({ ...a, description: arArchive[a.name] ?? a.description }));
  return {
    projects: localizedProjects,
    stackLayers: localizedStack,
    archive: localizedArchive,
    heroStats: heroStats.map((s, i) => ({ value: s.value, label: ar.hero.statsLabels[i] ?? s.label })),
    tickerItems: [...arTicker],
  };
}
