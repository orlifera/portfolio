import Offers from "./Offers";
import Reveal from "./Reveal";
import SectionHeader from "./SectionHeader";
import ServicesDetail from "./ServicesDetail";

/** The desk stays put while the glass goes by. */
export default function Services() {
  return (
    <section id='services' className='gallery [--picture:url(/look/desk.webp)]'>
      <div className='shell relative py-[clamp(4rem,9vw,8rem)]'>
        <div className='grid gap-4 lg:grid-cols-12'>
          <div data-lens className='glass rounded-[2rem] p-6 sm:p-8 lg:col-span-5'>
            <SectionHeader lead="What can I do for you" title="My services" />
            <h3 className='mt-7 text-xl font-semibold leading-snug'>
              Fullstack Web and Mobile development
            </h3>
            <p className='mt-3 leading-relaxed'>
              Apart from my job with Parkito, I work as a freelancer building products for businesses and professionals who need clean, fast websites or mobile apps.
              I primarily focus on the Veneto Area, but I have no problem working outside the region.
            </p>
          </div>
          <Reveal index={1} className='lg:col-span-7'>
            <ServicesDetail />
          </Reveal>
        </div>

        <div id="offers" className='mt-[clamp(3rem,7vw,6rem)]'>
          <Offers />
        </div>
      </div>
    </section>
  )
}
