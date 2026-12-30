import { projectGroups, projects as all } from '@/data/';
import { withVersions } from '@/lib/versions';
import HonestWork from './HonestWork';
import ProjectCard from './ProjectCard';
import Reveal from './Reveal';
import Room from './Room';
import SectionHeader from './SectionHeader';

export default async function Projects() {
  const projects = await withVersions(all);
  return (
    <section id='projects' className='py-[clamp(4rem,9vw,7rem)]'>
      <div className='mx-auto w-[min(100%-1.5rem,84rem)] lg:w-[min(100%-5rem,84rem)]'>
        <SectionHeader
          lead={<p>Hey, take a look around. <HonestWork /></p>}
          title="My projects"
          className='max-sm:px-2'
        />

        {projectGroups.map(({ id, title, text }) => {
          const group = projects.filter((project) => project.group === id);
          return (
            <section key={id} aria-labelledby={`projects-${id}`} className='mt-12 sm:mt-16'>
              <Reveal className='mb-6 max-sm:px-2'>
                <h3 id={`projects-${id}`} className='display text-3xl sm:text-4xl'>{title}</h3>
                <p className='mt-2 max-w-[60ch] text-muted-foreground'>{text}</p>
              </Reveal>

              {id === 'mac' ? <Reveal><Room projects={group} /></Reveal> : (
                <ul className='grid gap-5 sm:gap-6 md:grid-cols-2 xl:grid-cols-3'>
                  {group.map((project, index) => (
                    <Reveal
                      as='li'
                      key={project.title}
                      index={index}
                      // An odd number of cards: the last one out sits in the middle when there are two columns.
                      className='min-w-0 md:max-xl:last:odd:col-span-2 md:max-xl:last:odd:mx-auto md:max-xl:last:odd:w-[calc(50%-0.75rem)]'
                    >
                      <ProjectCard {...project} />
                    </Reveal>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </section>
  )
}
