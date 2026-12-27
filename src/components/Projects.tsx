import { projects } from '@/data/';
import HonestWork from './HonestWork';
import ProjectCard from './ProjectCard';
import ProjectScene from './ProjectScene';
import Reveal from './Reveal';
import SectionHeader from './SectionHeader';

const scenes = projects.filter((project) => project.layout === 'scene');
const large = projects.filter((project) => project.layout === 'wide' || project.layout === 'phones');
const others = projects.filter((project) => !project.layout);

export default function Projects() {
  return (
    <section id='projects' data-depth='1' className='py-[clamp(4rem,9vw,7rem)]'>
      <div className='shell'>
        <SectionHeader
          lead={<p>Hey, take a look around. <HonestWork /></p>}
          title="My projects"
        />
      </div>

      <div className='mt-10 space-y-8 sm:mt-14 sm:space-y-14'>
        {scenes.map((project) => <ProjectScene key={project.title} {...project} />)}
      </div>

      <div className='shell mt-8 space-y-5 sm:mt-14 sm:space-y-6'>
        {/* The phones stand beside the two wide cards, as tall as both together. */}
        <ul className='grid gap-5 sm:gap-6 lg:grid-cols-12'>
          {large.map((project, index) => (
            <Reveal
              as='li'
              key={project.title}
              index={index}
              className={project.layout === 'phones'
                ? 'min-w-0 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1'
                : 'min-w-0 lg:col-span-7 lg:col-start-1'}
            >
              <ProjectCard {...project} />
            </Reveal>
          ))}
        </ul>

        <ul className='grid grid-cols-[repeat(auto-fit,minmax(min(19rem,100%),1fr))] gap-5 sm:gap-6'>
          {others.map((project, index) => (
            <Reveal as='li' key={project.title} index={index % 3} className='min-w-0'>
              <ProjectCard {...project} />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
