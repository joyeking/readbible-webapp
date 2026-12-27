import React from 'react';
import { BookMarked, BookOpen, Brush, ChevronRight, Heart, Shapes } from 'lucide-react';
import { LIBRARY_CATALOG } from '../data/libraryCatalog.js';

const TOOL_CARDS = [
  { id: 'study', icon: BookMarked, title: 'Study Bible', description: LIBRARY_CATALOG.study.subtitle },
  { id: 'devotional', icon: Heart, title: 'Devotional Bible', description: LIBRARY_CATALOG.devotional.subtitle },
  { id: 'blueprint', icon: Shapes, title: 'Bible Blueprint', description: 'Explore Scripture structure, themes, and linked notes.' },
  { id: 'illustrated', icon: Brush, title: 'Illustrated Bible', description: LIBRARY_CATALOG.illustrated.subtitle },
  { id: 'kids', icon: BookOpen, title: 'Bibles for Kids', description: LIBRARY_CATALOG.kids.subtitle },
];

export default function StudyToolsPage({ onOpenLibrary, onOpenBlueprint }) {
  return (
    <section className='study-tools-page'>
      <header className='page-header-row workspace-heading'>
        <div>
          <h1>Study Tools</h1>
          <p>Explore study editions, devotionals, illustrations, and Bible Blueprint.</p>
        </div>
      </header>

      <div className='study-tool-grid'>
        {TOOL_CARDS.map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type='button'
              className='study-tool-card'
              onClick={() => (item.id === 'blueprint' ? onOpenBlueprint() : onOpenLibrary(item.id))}
            >
              <span className='study-tool-icon'>
                <Icon size={22} aria-hidden='true' />
              </span>
              <span className='study-tool-copy'>
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </span>
              <ChevronRight className='study-tool-arrow' size={17} aria-hidden='true' />
            </button>
          );
        })}
      </div>
    </section>
  );
}
