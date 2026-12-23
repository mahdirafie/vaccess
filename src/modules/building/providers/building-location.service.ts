import { Injectable, NotFoundException } from '@nestjs/common';
import { ProvinceRepository } from '../repositories/province.repository';
import { CityRepository } from '../repositories/city.repository';

@Injectable()
export class BuildingLocationService {
  constructor(
    private readonly provinceRepository: ProvinceRepository,
    private readonly cityRepository: CityRepository,
  ) {}

  async listProvinces() {
    const provinces = await this.provinceRepository.findAllOrdered();
    return provinces.map((province) => ({
      id: province.id,
      officialId: province.officialId,
      name: province.name,
      slug: province.slug,
      telPrefix: province.telPrefix ?? null,
    }));
  }

  async listCitiesByProvince(provinceId: string) {
    const province = await this.provinceRepository.findOne({ id: provinceId });
    if (!province) {
      throw new NotFoundException('Province not found');
    }

    const cities = await this.cityRepository.findByProvinceId(provinceId);
    return cities.map((city) => ({
      id: city.id,
      officialId: city.officialId,
      name: city.name,
      slug: city.slug,
      provinceId: province.id,
    }));
  }
}