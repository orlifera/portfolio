import { projects } from '@/data/';
import HonestWork from './HonestWork';
import ProjectCard from './ProjectCard';
import Reveal from './Reveal';
import SectionHeader from './SectionHeader';

export default function Projects() {
  return (
    <section id='projects' className='py-[clamp(4rem,9vw,7rem)]'>
      <div className='mx-auto w-[min(100%-1.5rem,84rem)] lg:w-[min(100%-5rem,84rem)]'>
        <SectionHeader
          lead={<p>Hey, take a look around. <HonestWork /></p>}
          title="My projects"
          className='max-sm:px-2'
        />

        <ul className='mt-10 grid gap-5 sm:mt-14 sm:gap-6 md:grid-cols-2 xl:grid-cols-3'>
          {projects.map((project, index) => (
            <Reveal
              as='li'
              key={project.title}
              index={index % 3}
              // An odd number of cards: the last one out sits in the middle when there are two columns.
              className='min-w-0 md:max-xl:last:odd:col-span-2 md:max-xl:last:odd:mx-auto md:max-xl:last:odd:w-[calc(50%-0.75rem)]'
            >
              <ProjectCard {...project} />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
